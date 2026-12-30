/**
 * Accounts, sessions and the admin check for the Worker.
 *
 * Passwords are PBKDF2-SHA256 with a per-user salt (Web Crypto, no dependency).
 * Sessions live in KV and travel as an HttpOnly cookie, so the browser never
 * holds anything the server did not issue.
 */

export interface AuthEnv {
    DB: D1DatabaseLike;
    SESSIONS: KVNamespaceLike;
    SESSION_SECRET?: string;
}

export interface D1Result<T = Record<string, unknown>> {
    results?: T[];
    success?: boolean;
}

export interface D1PreparedStatementLike {
    bind(...values: unknown[]): D1PreparedStatementLike;
    first<T = Record<string, unknown>>(): Promise<T | null>;
    all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
    run(): Promise<unknown>;
}

export interface D1DatabaseLike {
    prepare(query: string): D1PreparedStatementLike;
    batch(statements: D1PreparedStatementLike[]): Promise<unknown>;
}

export interface KVNamespaceLike {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
    delete(key: string): Promise<void>;
    list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<{
        keys: Array<{ name: string }>;
        list_complete?: boolean;
        cursor?: string;
    }>;
}

export const SESSION_COOKIE = "noya_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
// Workers on the free plan cap CPU per request, so the work factor is kept
// inside that budget. The count travels with each hash, so older hashes still
// verify at the strength they were made with.
const PBKDF2_ITERATIONS = 10_000;
const LEGACY_PBKDF2_ITERATIONS = 120_000;

export interface SessionUser {
    id: string;
    email: string;
    role: string;
    is_active: number;
    display_name?: string | null;
    daily_message_cap: number | null;
}

function toBase64(bytes: ArrayBuffer | Uint8Array): string {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let binary = "";
    for (const byte of view) binary += String.fromCharCode(byte);
    return btoa(binary);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
    const binary = atob(value);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

export async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
    const actualSalt = salt ?? toBase64(crypto.getRandomValues(new Uint8Array(16)));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: fromBase64(actualSalt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
        key,
        256
    );
    return { hash: `pbkdf2:${PBKDF2_ITERATIONS}:${toBase64(bits)}`, salt: actualSalt };
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
    const tagged = /^pbkdf2:(\d+):(.+)$/.exec(hash);
    const iterations = tagged ? Number(tagged[1]) : LEGACY_PBKDF2_ITERATIONS;
    const expected = tagged ? tagged[2] : hash;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: fromBase64(salt), iterations, hash: "SHA-256" },
        key,
        256
    );
    const attempt = { hash: toBase64(bits) };
    if (attempt.hash.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < attempt.hash.length; i++) diff |= attempt.hash.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
}

export function parseCookies(header?: string | null): Record<string, string> {
    const out: Record<string, string> = {};
    if (!header) return out;
    for (const part of header.split(";")) {
        const index = part.indexOf("=");
        if (index === -1) continue;
        out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    }
    return out;
}

export function sessionCookie(token: string, maxAgeSeconds = SESSION_TTL_SECONDS): string {
    return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie(): string {
    return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function createSession(env: AuthEnv, userId: string): Promise<string> {
    const token = toBase64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, "");
    const createdAt = Date.now();
    await env.SESSIONS.put(`session:${token}`, JSON.stringify({ userId, createdAt }), {
        expirationTtl: SESSION_TTL_SECONDS,
    });
    // Indexed per account so the user can see and end their other devices.
    await env.SESSIONS.put(`user-session:${userId}:${token}`, JSON.stringify({ createdAt }), {
        expirationTtl: SESSION_TTL_SECONDS,
    });
    return token;
}

export interface SessionSummary {
    token: string;
    createdAt: number;
    current: boolean;
}

export async function listSessions(env: AuthEnv, userId: string, currentToken?: string): Promise<SessionSummary[]> {
    const listed = await env.SESSIONS.list({ prefix: `user-session:${userId}:` });
    const sessions: SessionSummary[] = [];
    for (const key of listed.keys ?? []) {
        const token = key.name.slice(`user-session:${userId}:`.length);
        let createdAt = 0;
        try {
            const raw = await env.SESSIONS.get(key.name);
            createdAt = raw ? (JSON.parse(raw) as { createdAt?: number }).createdAt ?? 0 : 0;
        } catch {
            createdAt = 0;
        }
        sessions.push({ token, createdAt, current: token === currentToken });
    }
    return sessions.sort((a, b) => b.createdAt - a.createdAt);
}

/** Ends every session for this account except the one making the request. */
export async function revokeOtherSessions(env: AuthEnv, userId: string, keepToken?: string): Promise<number> {
    const sessions = await listSessions(env, userId, keepToken);
    let ended = 0;
    for (const session of sessions) {
        if (session.current) continue;
        await env.SESSIONS.delete(`session:${session.token}`);
        await env.SESSIONS.delete(`user-session:${userId}:${session.token}`);
        ended += 1;
    }
    return ended;
}

export async function currentUser(request: Request, env: AuthEnv): Promise<SessionUser | null> {
    const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
    if (!token) return null;
    const raw = await env.SESSIONS.get(`session:${token}`);
    if (!raw) return null;
    let userId: string | null = null;
    try {
        userId = (JSON.parse(raw) as { userId?: string }).userId ?? null;
    } catch {
        return null;
    }
    if (!userId) return null;
    const user = await env.DB.prepare(
        "SELECT id, email, role, is_active, daily_message_cap, display_name FROM users WHERE id = ?"
    )
        .bind(userId)
        .first<SessionUser>();
    if (!user || !user.is_active) return null;
    return user;
}

export async function destroySession(request: Request, env: AuthEnv): Promise<void> {
    const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
    if (!token) return;
    const raw = await env.SESSIONS.get(`session:${token}`);
    await env.SESSIONS.delete(`session:${token}`);
    if (raw) {
        try {
            const { userId } = JSON.parse(raw) as { userId?: string };
            if (userId) await env.SESSIONS.delete(`user-session:${userId}:${token}`);
        } catch {
            // the token is gone either way
        }
    }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json", ...headers },
    });
}

/** First account to register owns the app; everyone after is a normal user. */
export async function nextRole(env: AuthEnv): Promise<"admin" | "user"> {
    const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM users").first<{ count: number }>();
    return (row?.count ?? 0) === 0 ? "admin" : "user";
}

export type UsageKind = "messages" | "images" | "voice";

export interface UsageRow {
    messages: number;
    images: number;
    voice: number;
}

function todayKey(): string {
    return new Date().toISOString().slice(0, 10);
}

/** Adds one to today's counter for this account. Silent: usage never breaks a request. */
export async function bumpUsage(env: AuthEnv, userId: string, kind: UsageKind): Promise<void> {
    if (!env.DB) return;
    try {
        await env.DB.prepare(
            `INSERT INTO usage_daily (user_id, day, ${kind}) VALUES (?, ?, 1)
             ON CONFLICT(user_id, day) DO UPDATE SET ${kind} = ${kind} + 1`
        )
            .bind(userId, todayKey())
            .run();
    } catch {
        // counting is best-effort
    }
}

export async function usageToday(env: AuthEnv, userId: string): Promise<UsageRow> {
    if (!env.DB) return { messages: 0, images: 0, voice: 0 };
    const row = (await env.DB.prepare(
        "SELECT messages, images, voice FROM usage_daily WHERE user_id = ? AND day = ?"
    )
        .bind(userId, todayKey())
        .first()) as UsageRow | null;
    return { messages: row?.messages ?? 0, images: row?.images ?? 0, voice: row?.voice ?? 0 };
}

/** The account's daily message cap, or null when it has none. */
export async function dailyCap(env: AuthEnv, userId: string): Promise<number | null> {
    if (!env.DB) return null;
    const row = (await env.DB.prepare("SELECT daily_message_cap FROM users WHERE id = ?").bind(userId).first()) as
        | { daily_message_cap: number | null }
        | null;
    return row?.daily_message_cap ?? null;
}

/** How long a recovery link stays good for. One hour, as agreed. */
export const RECOVERY_TTL_MS = 60 * 60 * 1000;

async function sha256Hex(value: string): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    const bytes = new Uint8Array(digest);
    let out = "";
    for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
    return out;
}

/**
 * Makes a one-hour, one-use recovery link for this account and returns it.
 * Only the hash of the token is stored, so the row alone cannot be replayed.
 */
export async function createRecoveryLink(
    env: AuthEnv,
    userId: string,
    origin: string
): Promise<{ url: string; expiresAt: number }> {
    const token = toBase64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, "");
    const now = Date.now();
    const expiresAt = now + RECOVERY_TTL_MS;
    // A fresh link retires the old ones: there is never more than one way in.
    await env.DB.prepare("UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL")
        .bind(now, userId)
        .run();
    await env.DB.prepare(
        "INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
    )
        .bind(await sha256Hex(token), userId, now, expiresAt)
        .run();
    return { url: `${origin.replace(/\/$/, "")}/reset?token=${token}`, expiresAt };
}

export interface RecoveryLookup {
    userId: string;
    expiresAt: number;
}

/** Finds the link behind a token, if it is still unused and unexpired. */
export async function findRecoveryLink(env: AuthEnv, token: string): Promise<RecoveryLookup | null> {
    if (!token) return null;
    const row = await env.DB.prepare(
        "SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?"
    )
        .bind(await sha256Hex(token))
        .first<{ user_id: string; expires_at: number; used_at: number | null }>();
    if (!row || row.used_at) return null;
    if (row.expires_at <= Date.now()) return null;
    return { userId: row.user_id, expiresAt: row.expires_at };
}

/** Burns the link. Called once the password has actually changed. */
export async function spendRecoveryLink(env: AuthEnv, token: string): Promise<void> {
    await env.DB.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?")
        .bind(Date.now(), await sha256Hex(token))
        .run();
}

/** Ends every session on the account, including the one making the request. */
export async function revokeAllSessions(env: AuthEnv, userId: string): Promise<number> {
    const sessions = await listSessions(env, userId);
    for (const session of sessions) {
        await env.SESSIONS.delete(`session:${session.token}`);
        await env.SESSIONS.delete(`user-session:${userId}:${session.token}`);
    }
    return sessions.length;
}
