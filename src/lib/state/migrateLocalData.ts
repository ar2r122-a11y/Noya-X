/**
 * Hands the data already sitting in this browser to the signed-in account, once.
 *
 * Everything the app kept locally (characters, images, conversation, memory,
 * story) is posted to the server so a fresh device can pull it back. The local
 * copy stays as the working cache; the flag only stops a second upload.
 */

const MIGRATED_FLAG = "nova-x-migrated-for";

function read(key: string): unknown {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export async function migrateLocalData(options: { force?: boolean } = {}): Promise<boolean> {
    try {
        const me = await fetch("/api/auth/me");
        if (!me.ok) return false;
        const { user } = (await me.json()) as { user?: { id: string } };
        if (!user?.id) return false;
        // `force` is for the sync path: it runs on every open, so anything
        // created after the first upload still reaches the account. The
        // server side is idempotent (characters upsert, messages ignore
        // duplicates), so repeating it costs nothing.
        if (!options.force && localStorage.getItem(MIGRATED_FLAG) === user.id) return false;

        const appState = read("nova-x-ai-app") as { state?: { characters?: unknown[]; images?: unknown[] } } | null;
        const chat = read("nova-x-chat-v1") as { messages?: unknown[]; characterId?: string | null } | null;
        // Conversations now live per character in v2. Reading only the legacy
        // single thread uploaded the characters and none of the words.
        const chatV2 = read("nova-x-chat-v2") as {
            threads?: Record<string, { messages?: Array<Record<string, unknown>> }>;
        } | null;
        const threadMessages: Array<Record<string, unknown>> = [];
        for (const [characterId, thread] of Object.entries(chatV2?.threads ?? {})) {
            for (const message of thread?.messages ?? []) {
                threadMessages.push({ ...message, characterId });
            }
        }
        const allMessages = threadMessages.length > 0
            ? threadMessages
            : (chat?.messages ?? []).map((message) => ({
                ...(message as Record<string, unknown>),
                characterId: chat?.characterId ?? undefined,
            }));
        const memory = read("nova-x-memory") as { state?: { memories?: Record<string, unknown> } } | null;
        const story = read("nova-x-story") as { state?: { stories?: Record<string, unknown> } } | null;

        // The character sheet the model reads lives in the engine's own store
        // (`nova-storage`), not in the app store. Sending it with the character
        // is what lets another device rebuild the exact sheet, opening line
        // included, instead of a name and a picture.
        const engineCharacters = (read("nova-storage") as { characters?: Array<{ id: string; data: string }> } | null)
            ?.characters ?? [];
        const engineById = new Map(engineCharacters.filter((entity) => entity?.id).map((entity) => [entity.id, entity]));

        const payload = {
            characters: (appState?.state?.characters ?? []).map((character) => {
                const entity = engineById.get((character as { id?: string }).id ?? "");
                return entity ? { ...(character as Record<string, unknown>), __engine: entity } : character;
            }),
            images: appState?.state?.images ?? [],
            // The stored message has no character of its own; the thread it sits
            // in is the one that was open. Without this the server could not tell
            // which character a restored message belonged to.
            messages: allMessages,
            characterId: chat?.characterId ?? null,
            memories: memory?.state?.memories ?? {},
            stories: story?.state?.stories ?? {},
        };

        const hasAnything =
            payload.characters.length + payload.messages.length + Object.keys(payload.memories).length > 0;
        if (!hasAnything) {
            localStorage.setItem(MIGRATED_FLAG, user.id);
            return false;
        }

        const response = await fetch("/api/account/migrate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        if (!response.ok) return false;
        localStorage.setItem(MIGRATED_FLAG, user.id);
        return true;
    } catch {
        return false;
    }
}
