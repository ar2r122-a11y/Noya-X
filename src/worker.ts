import { generateImages, providerStatus, type ImageEnv } from "./lib/imageProviders";
import { chatCompletion, type ChatEnv } from "./lib/chatProviders";
import { synthesize, speechStatus, type SpeechEnv } from "./lib/speechProviders";
import {
  bumpUsage,
  createSession,
  listSessions,
  parseCookies,
  revokeOtherSessions,
  SESSION_COOKIE,
  currentUser,
  destroySession,
  hashPassword,
  json,
  createRecoveryLink,
  findRecoveryLink,
  spendRecoveryLink,
  revokeAllSessions,
  RECOVERY_TTL_MS,
  nextRole,
  sessionCookie,
  clearSessionCookie,
  verifyPassword,
  dailyCap,
  usageToday,
  type AuthEnv,
} from "./lib/auth";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * One shared password in front of the whole app, so a public link cannot spend
 * the provider keys. Set it with `wrangler secret put APP_PASSWORD`; when the
 * secret is absent (local dev) the app stays open.
 */
function passwordGate(request: Request, env: Record<string, unknown>): Response | null {
  const expected = env.APP_PASSWORD as string | undefined;
  if (!expected) return null;
  const header = request.headers.get("Authorization") || "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const password = decoded.slice(decoded.indexOf(":") + 1);
      if (timingSafeEqual(password, expected)) return null;
    } catch {
      // fall through to the challenge
    }
  }
  return new Response("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Noya X", charset="UTF-8"' }
  });
}

export default {
  async fetch(request: Request, env: Record<string, unknown>): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname !== "/api/health") {
      const denied = passwordGate(request, env);
      if (denied) return denied;
    }


  /** The signed-in account behind this request, when accounts are configured. */
  async function sessionFor(request: Request, env: Record<string, unknown>): Promise<AuthEnv & { user: { id: string } | null }> {
    const authEnv = env as unknown as AuthEnv;
    if (!authEnv.DB) return Object.assign(authEnv, { user: null });
    const user = await currentUser(request, authEnv).catch(() => null);
    return Object.assign(authEnv, { user: user ? { id: user.id } : null });
  }

    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
    }

    if (url.pathname === "/api/ai/speech") {
      const envs = env as unknown as SpeechEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: speechStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      try {
        const body = await request.json();
        const result = await synthesize(body, envs);
        if (result.ok && result.audio) {
          const authEnv = await sessionFor(request, env as unknown as Record<string, unknown>);
          if (authEnv.user) await bumpUsage(authEnv, authEnv.user.id, "voice");
        }
        if (!result.ok || !result.audio) {
          return new Response(JSON.stringify({ error: result.error || "speech-failed" }), {
            status: result.status,
            headers: { "Content-Type": "application/json" }
          });
        }
        return new Response(result.audio, {
          headers: { "Content-Type": result.contentType || "audio/mpeg" }
        });
      } catch {
        return new Response(JSON.stringify({ error: "speech-failed" }), { status: 502 });
      }
    }

    if (url.pathname === "/api/ai/image") {
      const envs = env as unknown as ImageEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: providerStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const result = await generateImages(body, envs);
          if (result.images.length) {
            const authEnv = await sessionFor(request, env as unknown as Record<string, unknown>);
            if (authEnv.user) await bumpUsage(authEnv, authEnv.user.id, "images");
          }
          return new Response(JSON.stringify(result), {
            status: result.images.length ? 200 : 502,
            headers: { "Content-Type": "application/json" }
          });
        } catch {
          return new Response(JSON.stringify({ images: [], provider: "none", error: "bad-request" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      return new Response("Method not allowed", { status: 405 });
    }

    /* ---------------- accounts ---------------- */
    if (
      url.pathname.startsWith("/api/auth/") ||
      url.pathname.startsWith("/api/admin/") ||
      url.pathname.startsWith("/api/account/")
    ) {
      const authEnv = env as unknown as AuthEnv;
      if (!authEnv.DB || !authEnv.SESSIONS) {
        return json({ error: "accounts-not-configured" }, 503);
      }

      if (url.pathname === "/api/auth/register" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const email = (body.email || "").trim().toLowerCase();
        const password = body.password || "";
        if (!email.includes("@") || password.length < 8) {
          return json({ error: "invalid-email-or-password" }, 400);
        }
        const existing = await authEnv.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
        if (existing) return json({ error: "email-taken" }, 409);
        const role = await nextRole(authEnv);
        const { hash, salt } = await hashPassword(password);
        const id = `usr_${crypto.randomUUID()}`;
        await authEnv.DB.prepare(
          "INSERT INTO users (id, email, password_hash, salt, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
        )
          .bind(id, email, hash, salt, role, Date.now())
          .run();
        const token = await createSession(authEnv, id);
        return json({ user: { id, email, role } }, 200, { "Set-Cookie": sessionCookie(token) });
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const email = (body.email || "").trim().toLowerCase();
        const row = await authEnv.DB.prepare(
          "SELECT id, email, password_hash, salt, role, is_active, display_name FROM users WHERE email = ?"
        )
          .bind(email)
          .first<{
            id: string;
            email: string;
            password_hash: string;
            salt: string;
            role: string;
            is_active: number;
            display_name: string | null;
          }>();
        if (!row) return json({ error: "invalid-credentials" }, 401);
        if (!row.is_active) return json({ error: "account-disabled" }, 403);
        const ok = await verifyPassword(body.password || "", row.password_hash, row.salt);
        if (!ok) return json({ error: "invalid-credentials" }, 401);
        await authEnv.DB.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").bind(Date.now(), row.id).run();
        const token = await createSession(authEnv, row.id);
        return json(
          { user: { id: row.id, email: row.email, role: row.role, displayName: row.display_name ?? null } },
          200,
          { "Set-Cookie": sessionCookie(token) }
        );
      }

      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        await destroySession(request, authEnv);
        return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
      }

      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        const user = await currentUser(request, authEnv);
        return user ? json({ user }) : json({ user: null }, 401);
      }

      /* The recovery link: generated from Settings, good for one hour, one use.
         It is a link and never a password, and it is the only way back in for
         an account whose password is gone. */
      if (url.pathname === "/api/auth/reset-password" && request.method === "GET") {
        const token = url.searchParams.get("token") || "";
        const found = await findRecoveryLink(authEnv, token);
        return found
          ? json({ valid: true, expiresAt: found.expiresAt })
          : json({ valid: false, expiresAt: null });
      }

      if (url.pathname === "/api/auth/reset-password" && request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as { token?: string; newPassword?: string };
        const token = (body.token || "").trim();
        const next = body.newPassword || "";
        if (next.length < 8) return json({ error: "password-too-short" }, 400);
        const found = await findRecoveryLink(authEnv, token);
        if (!found) return json({ error: "link-invalid-or-expired" }, 410);
        const { hash, salt } = await hashPassword(next);
        await authEnv.DB.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE id = ?")
          .bind(hash, salt, found.userId)
          .run();
        await spendRecoveryLink(authEnv, token);
        const ended = await revokeAllSessions(authEnv, found.userId);
        return json({ ok: true, sessionsEnded: ended });
      }

      if (url.pathname === "/api/account/migrate" && request.method === "POST") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const body = (await request.json().catch(() => ({}))) as {
          characters?: Array<Record<string, unknown>>;
          messages?: Array<Record<string, unknown>>;
          memories?: Record<string, { summary?: string; turns?: number }>;
          stories?: Record<string, unknown>;
        };
        const now = Date.now();
        let characters = 0;
        for (const character of body.characters ?? []) {
          const id = String(character.id ?? "");
          if (!id) continue;
          await authEnv.DB.prepare(
            "INSERT INTO characters (id, user_id, payload, updated_at) VALUES (?, ?, ?, ?) " +
              "ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
          )
            .bind(id, user.id, JSON.stringify(character), now)
            .run();
          characters += 1;
        }
        let messages = 0;
        for (const message of body.messages ?? []) {
          const id = String(message.id ?? "");
          const content = String(message.content ?? "");
          if (!id || !content) continue;
          await authEnv.DB.prepare(
            "INSERT INTO messages (id, user_id, character_id, role, content, image_uri, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) " +
              "ON CONFLICT(id) DO NOTHING"
          )
            .bind(
              id,
              user.id,
              String(message.characterId ?? body.messages?.[0]?.characterId ?? "unknown"),
              String(message.role ?? "user"),
              content,
              null,
              Number(message.timestamp ?? now)
            )
            .run();
          messages += 1;
        }
        let memories = 0;
        for (const [characterId, memory] of Object.entries(body.memories ?? {})) {
          if (!memory?.summary) continue;
          await authEnv.DB.prepare(
            "INSERT INTO memories (user_id, character_id, summary, turns, updated_at) VALUES (?, ?, ?, ?, ?) " +
              "ON CONFLICT(user_id, character_id) DO UPDATE SET summary = excluded.summary, turns = excluded.turns, updated_at = excluded.updated_at"
          )
            .bind(user.id, characterId, memory.summary, memory.turns ?? 0, now)
            .run();
          memories += 1;
        }
        return json({ ok: true, characters, messages, memories });
      }

      // What this account holds, so a second device can open the same threads.
      // The upload side (migrate) has always existed; without this read the copy
      // in D1 was a backup nothing could restore from.
      if (url.pathname === "/api/account/state" && request.method === "GET") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);

        const characterRows = await authEnv.DB.prepare(
          "SELECT payload, updated_at FROM characters WHERE user_id = ? ORDER BY updated_at ASC"
        )
          .bind(user.id)
          .all<{ payload: string; updated_at: number }>();
        const messageRows = await authEnv.DB.prepare(
          "SELECT id, character_id, role, content, image_uri, created_at FROM messages WHERE user_id = ? ORDER BY created_at ASC"
        )
          .bind(user.id)
          .all<{
            id: string;
            character_id: string;
            role: string;
            content: string;
            image_uri: string | null;
            created_at: number;
          }>();
        const memoryRows = await authEnv.DB.prepare(
          "SELECT character_id, summary, turns FROM memories WHERE user_id = ?"
        )
          .bind(user.id)
          .all<{ character_id: string; summary: string; turns: number }>();

        const characters: unknown[] = [];
        for (const row of characterRows.results ?? []) {
          try {
            characters.push(JSON.parse(row.payload));
          } catch {
            // a row that will not parse is skipped, not fatal
          }
        }

        // Rows uploaded before the client sent a character id were stored as
        // "unknown". With one character on the account the owner is not in
        // doubt, so those rows are restored to it instead of being dropped.
        const onlyCharacter = characters.length === 1
          ? String((characters[0] as { id?: string }).id ?? "")
          : "";
        const messages = (messageRows.results ?? []).map((row) => ({
          id: row.id,
          characterId: row.character_id && row.character_id !== "unknown" ? row.character_id : onlyCharacter,
          role: row.role,
          content: row.content,
          imageUri: row.image_uri,
          createdAt: row.created_at,
        }));

        const memories: Record<string, { summary: string; turns: number }> = {};
        for (const row of memoryRows.results ?? []) {
          memories[row.character_id] = { summary: row.summary, turns: row.turns };
        }

        return json({ characters, messages, memories });
      }

      if (url.pathname === "/api/account/recovery-link" && request.method === "POST") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const { url: link, expiresAt } = await createRecoveryLink(authEnv, user.id, url.origin);
        return json({ url: link, expiresAt, ttlMs: RECOVERY_TTL_MS });
      }

      // Only the admin routes are admin-only. The account routes below each
      // check the signed-in user themselves and only ever touch that user, so
      // gating them behind admin locked ordinary accounts out of their own
      // password, name and device list.
      if (url.pathname.startsWith("/api/admin/")) {
        const admin = await currentUser(request, authEnv);
        if (!admin || admin.role !== "admin") return json({ error: "forbidden" }, 403);
      }

      if (url.pathname === "/api/account/password" && request.method === "POST") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const body = (await request.json().catch(() => ({}))) as { currentPassword?: string; newPassword?: string };
        const current = body.currentPassword ?? "";
        const next = body.newPassword ?? "";
        if (next.length < 8) return json({ error: "password-too-short" }, 400);
        const row = (await authEnv.DB.prepare("SELECT password_hash, salt FROM users WHERE id = ?").bind(user.id).first()) as
          | { password_hash: string; salt: string }
          | null;
        if (!row) return json({ error: "unauthorized" }, 401);
        if (!(await verifyPassword(current, row.password_hash, row.salt))) {
          return json({ error: "wrong-password" }, 403);
        }
        const { hash, salt } = await hashPassword(next);
        await authEnv.DB.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE id = ?").bind(hash, salt, user.id).run();
        const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
        const ended = await revokeOtherSessions(authEnv, user.id, token);
        return json({ ok: true, sessionsEnded: ended });
      }

      if (url.pathname === "/api/account/profile" && request.method === "POST") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const body = (await request.json().catch(() => ({}))) as { displayName?: string };
        const displayName = (body.displayName ?? "").trim().slice(0, 60);
        await authEnv.DB.prepare("UPDATE users SET display_name = ? WHERE id = ?").bind(displayName || null, user.id).run();
        return json({ ok: true, displayName: displayName || null });
      }

      if (url.pathname === "/api/account/sessions" && request.method === "GET") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
        const sessions = await listSessions(authEnv, user.id, token);
        return json({
          sessions: sessions.map((session) => ({
            createdAt: session.createdAt,
            current: session.current,
          })),
        });
      }

      if (url.pathname === "/api/account/sessions/revoke" && request.method === "POST") {
        const user = await currentUser(request, authEnv);
        if (!user) return json({ error: "unauthorized" }, 401);
        const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
        const ended = await revokeOtherSessions(authEnv, user.id, token);
        return json({ ok: true, sessionsEnded: ended });
      }

      if (url.pathname === "/api/admin/users" && request.method === "GET") {
        const today = new Date().toISOString().slice(0, 10);
        const rows = await authEnv.DB.prepare(
          `SELECT u.id, u.email, u.role, u.is_active, u.daily_message_cap, u.created_at, u.last_login_at,
                  COALESCE(x.messages, 0) AS messages, COALESCE(x.images, 0) AS images, COALESCE(x.voice, 0) AS voice
             FROM users u
             LEFT JOIN usage_daily x ON x.user_id = u.id AND x.day = ?
            ORDER BY u.created_at ASC`
        )
          .bind(today)
          .all();
        return json({ users: rows.results ?? [] });
      }

      if (url.pathname.startsWith("/api/admin/users/") && request.method === "POST") {
        const userId = url.pathname.split("/").pop() as string;
        const body = (await request.json().catch(() => ({}))) as { isActive?: boolean; dailyCap?: number | null };
        if (typeof body.isActive === "boolean") {
          await authEnv.DB.prepare("UPDATE users SET is_active = ? WHERE id = ?").bind(body.isActive ? 1 : 0, userId).run();
        }
        if (body.dailyCap !== undefined) {
          await authEnv.DB.prepare("UPDATE users SET daily_message_cap = ? WHERE id = ?").bind(body.dailyCap, userId).run();
        }
        return json({ ok: true });
      }

      return json({ error: "not-found" }, 404);
    }

    // The Arabic twin of generated text, kept per account. The English stays the
    // source in the app; this only answers "what does an Arabic reader see".
    if (url.pathname === "/api/translations") {
      const authEnv = await sessionFor(request, env as unknown as Record<string, unknown>);
      const user = authEnv.user;
      if (!user || !authEnv.DB) {
        if (request.method === "GET") return json({ pairs: {} });
        return json({ ok: false, error: "unauthorized" }, 401);
      }
      const target = (url.searchParams.get("target") === "en" ? "en" : "ar");

      if (request.method === "GET") {
        const rows = await authEnv.DB
          .prepare("SELECT key, text FROM translations WHERE user_id = ? AND target = ?")
          .bind(user.id, target)
          .all<{ key: string; text: string }>();
        const pairs: Record<string, string> = {};
        for (const row of rows.results ?? []) pairs[row.key] = row.text;
        return json({ pairs });
      }

      if (request.method === "POST") {
        const body = (await request.json().catch(() => ({}))) as { target?: string; pairs?: Record<string, string> };
        const pairs = body.pairs ?? {};
        const now = Date.now();
        const statements = Object.entries(pairs)
          .filter(([key, text]) => key && typeof text === "string" && text.trim())
          .slice(0, 200)
          .map(([key, text]) =>
            authEnv.DB!.prepare(
              "INSERT INTO translations (user_id, target, key, text, updated_at) VALUES (?, ?, ?, ?, ?) " +
                "ON CONFLICT(user_id, target, key) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at"
            ).bind(user.id, target, key, text.slice(0, 4000), now)
          );
        if (statements.length) await authEnv.DB.batch(statements);
        return json({ ok: true, saved: statements.length });
      }

      return json({ error: "not-found" }, 404);
    }

    // One translation call per screen: the strings the reader is looking at, in
    // and out as JSON, so the cache is filled in a single request.
    if (url.pathname === "/api/translate" && request.method === "POST") {
      try {
        const body = (await request.json().catch(() => ({}))) as { texts?: unknown; target?: string };
        const texts = (Array.isArray(body.texts) ? body.texts : [])
          .map((text) => String(text ?? "").trim())
          .filter((text) => text.length > 0 && text.length < 1200)
          .slice(0, 24);
        if (!texts.length) return json({ pairs: {} });
        const target = body.target === "en" ? "English" : "Arabic";

        const instruction = [
          `Translate each string into ${target}.`,
          target === "Arabic"
            ? "Use everyday Egyptian Arabic the way people speak it in Cairo, never formal written Arabic, and write no diacritics."
            : "Use plain everyday English, never literary or formal phrasing.",
          "Keep every name of a person or place exactly as written, in Latin letters, and never translate a name.",
          "Keep the tone plain and natural, as if the app were written in that language.",
          "Do not explain, do not add, do not leave a string out.",
          'Reply with JSON only, exactly this shape: {"pairs":[{"en":"<original>","out":"<translation>"}]}',
          "One entry per input string, in the same order.",
        ].join("\n");

        const payload = JSON.stringify({
          messages: [
            { role: "system", content: "You translate short interface strings. You reply with JSON and nothing else." },
            { role: "user", content: `${instruction}\n${JSON.stringify(texts)}` },
          ],
          temperature: 0,
          max_tokens: 1500,
          noLanguageRule: true,
        });

        const result = await chatCompletion(payload, env as unknown as ChatEnv, request.headers.get("cookie"));
        if (!result.ok) return json({ pairs: {}, error: "translate-failed" }, 502);

        const content = (result.data as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]?.message?.content ?? "";
        const cleaned = content.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
        let parsed: { pairs?: Array<{ en?: string; out?: string }> } = {};
        try {
          parsed = JSON.parse(cleaned) as typeof parsed;
        } catch {
          const start = cleaned.indexOf("{");
          const end = cleaned.lastIndexOf("}");
          if (start >= 0 && end > start) {
            try {
              parsed = JSON.parse(cleaned.slice(start, end + 1)) as typeof parsed;
            } catch {
              parsed = {};
            }
          }
        }

        const pairs: Record<string, string> = {};
        for (const entry of parsed.pairs ?? []) {
          const source = (entry?.en ?? "").trim();
          const out = (entry?.out ?? "").trim();
          if (source && out) pairs[source] = out;
        }
        return json({ pairs });
      } catch {
        return json({ pairs: {}, error: "translate-failed" }, 502);
      }
    }

    if (url.pathname === "/api/ai/chat") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      try {
        const authEnv = await sessionFor(request, env as unknown as Record<string, unknown>);
        if (authEnv.user) {
          const cap = await dailyCap(authEnv, authEnv.user.id);
          if (cap !== null) {
            const used = await usageToday(authEnv, authEnv.user.id);
            if (used.messages >= cap) return json({ error: "daily-cap-reached" }, 429);
          }
        }
        const body = await request.text();
        const result = await chatCompletion(body, env as unknown as ChatEnv, request.headers.get("cookie"));
        if (result.ok && authEnv.user) await bumpUsage(authEnv, authEnv.user.id, "messages");
        return new Response(JSON.stringify(result.data), {
          status: result.ok ? 200 : result.status,
          headers: { "Content-Type": "application/json" }
        });
      } catch {
        return new Response(JSON.stringify({ error: "chat-failed" }), {
          status: 502,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (url.pathname === "/api/ai/image") {
      const envs = env as unknown as ImageEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: providerStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const result = await generateImages(body, envs);
          return new Response(JSON.stringify(result), {
            status: result.images.length ? 200 : 502,
            headers: { "Content-Type": "application/json" }
          });
        } catch {
          return new Response(JSON.stringify({ images: [], provider: "none", error: "bad-request" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      return new Response("Method not allowed", { status: 405 });
    }

    if (url.pathname === "/api/ai/chat" && request.method === "POST") {
      try {
        const body = await request.text();
        const apiKey = env.OPENROUTER_API_KEY as string;

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "Nova X AI"
          },
          body
        });

        const data = await response.json();
        return new Response(JSON.stringify(data), {
          status: response.status,
          headers: { "Content-Type": "application/json" }
        });
      } catch {
        return new Response("Internal server error", { status: 500 });
      }
    }

    return (env.ASSETS as { fetch: (req: Request) => Promise<Response> }).fetch(request);
  }
};
