import { describe, it, expect, beforeEach } from "vitest";
import { createRecoveryLink, findRecoveryLink, spendRecoveryLink, RECOVERY_TTL_MS, type AuthEnv } from "./auth";

interface ResetRow {
    token_hash: string;
    user_id: string;
    created_at: number;
    expires_at: number;
    used_at: number | null;
}

/** Just enough D1 for the recovery queries: the real ones, run for real. */
function fakeEnv() {
    const rows: ResetRow[] = [];
    const users = new Map<string, { password_hash: string; salt: string }>([["usr_1", { password_hash: "old", salt: "s" }]]);
    const db = {
        prepare(query: string) {
            const bound: unknown[] = [];
            const statement = {
                bind(...values: unknown[]) {
                    bound.push(...values);
                    return statement;
                },
                async first() {
                    if (query.includes("FROM password_resets")) {
                        return rows.find((row) => row.token_hash === bound[0]) ?? null;
                    }
                    return null;
                },
                async all() {
                    return { results: [] };
                },
                async run() {
                    if (query.includes("INSERT INTO password_resets")) {
                        rows.push({
                            token_hash: String(bound[0]),
                            user_id: String(bound[1]),
                            created_at: Number(bound[2]),
                            expires_at: Number(bound[3]),
                            used_at: null,
                        });
                    } else if (query.includes("UPDATE password_resets SET used_at = ? WHERE user_id = ?")) {
                        for (const row of rows) {
                            if (row.user_id === bound[1] && row.used_at === null) row.used_at = Number(bound[0]);
                        }
                    } else if (query.includes("UPDATE password_resets SET used_at = ? WHERE token_hash = ?")) {
                        const row = rows.find((candidate) => candidate.token_hash === bound[1]);
                        if (row) row.used_at = Number(bound[0]);
                    } else if (query.includes("UPDATE users")) {
                        users.set("usr_1", { password_hash: String(bound[0]), salt: String(bound[1]) });
                    }
                    return {};
                },
            };
            return statement;
        },
        async batch() {
            return {};
        },
    };
    const sessions = new Map<string, string>();
    const kv = {
        async get(key: string) {
            return sessions.get(key) ?? null;
        },
        async put(key: string, value: string) {
            sessions.set(key, value);
        },
        async delete(key: string) {
            sessions.delete(key);
        },
        async list() {
            return { keys: Array.from(sessions.keys()).map((name) => ({ name })) };
        },
    };
    return { env: { DB: db, SESSIONS: kv } as unknown as AuthEnv, rows, users };
}

describe("recovery links", () => {
    beforeEach(() => {
        // nothing to reset: each test builds its own env
    });

    it("hands out a link that opens the reset page and stores only its hash", async () => {
        const { env, rows } = fakeEnv();
        const { url, expiresAt } = await createRecoveryLink(env, "usr_1", "https://noya.example/");

        expect(url.startsWith("https://noya.example/reset?token=")).toBe(true);
        expect(expiresAt - Date.now()).toBeLessThanOrEqual(RECOVERY_TTL_MS);
        const token = new URL(url).searchParams.get("token") as string;
        expect(rows).toHaveLength(1);
        expect(rows[0].token_hash).not.toBe(token);
        expect(await findRecoveryLink(env, token)).toMatchObject({ userId: "usr_1" });
    });

    it("stops working after one use", async () => {
        const { env } = fakeEnv();
        const token = new URL((await createRecoveryLink(env, "usr_1", "https://noya.example")).url).searchParams.get(
            "token"
        ) as string;

        await spendRecoveryLink(env, token);

        expect(await findRecoveryLink(env, token)).toBeNull();
    });

    it("stops working after an hour", async () => {
        const { env, rows } = fakeEnv();
        const token = new URL((await createRecoveryLink(env, "usr_1", "https://noya.example")).url).searchParams.get(
            "token"
        ) as string;

        rows[0].expires_at = Date.now() - 1;

        expect(await findRecoveryLink(env, token)).toBeNull();
    });

    it("retires the previous link when a new one is made", async () => {
        const { env } = fakeEnv();
        const first = new URL((await createRecoveryLink(env, "usr_1", "https://noya.example")).url).searchParams.get(
            "token"
        ) as string;
        await createRecoveryLink(env, "usr_1", "https://noya.example");

        expect(await findRecoveryLink(env, first)).toBeNull();
    });

    it("ignores a token that was never issued", async () => {
        const { env } = fakeEnv();
        expect(await findRecoveryLink(env, "not-a-real-token")).toBeNull();
        expect(await findRecoveryLink(env, "")).toBeNull();
    });
});
