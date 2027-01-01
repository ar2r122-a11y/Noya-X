/**
 * Pulls the account's own copy back into this browser.
 *
 * Until now the app only pushed: a signed-in account uploaded its characters
 * and messages to the server once, and nothing ever read them back, so a new
 * phone or a cleared browser started empty. This reads what the account holds
 * and folds it into the local store, which is what the chat page already knows
 * how to replay into the conversation engine.
 */

import { useAppStore } from "./CharacterStore";
import { useChatStore, type ChatMessage } from "./ChatStore";
import { getSharedStorageEngine } from "../engine/SharedInfrastructure";
import { migrateLocalData } from "./migrateLocalData";

interface AccountStateResponse {
    characters?: unknown[];
    messages?: Array<{
        id: string;
        characterId: string;
        role: string;
        content: string;
        imageUri?: string | null;
        createdAt: number;
    }>;
}

export interface AccountSyncResult {
    characters: number;
    messages: number;
}

export async function syncAccountState(): Promise<AccountSyncResult> {
    const empty: AccountSyncResult = { characters: 0, messages: 0 };
    try {
        const response = await fetch("/api/account/state");
        if (!response.ok) return empty;
        const data = (await response.json()) as AccountStateResponse;

        const characters = Array.isArray(data.characters) ? data.characters : [];

        // The sheet the model reads is the engine's own record, not the card in
        // the app store. It travels back inside the character, and is written
        // into the engine here so a fresh device gets the same character and
        // not just a name and a picture.
        const cards: Record<string, unknown>[] = [];
        for (const raw of characters) {
            const record = raw as { __engine?: { id?: string; data?: string } };
            const entity = record.__engine;
            if (entity?.id && typeof entity.data === "string") {
                try {
                    await getSharedStorageEngine()
                        .getRepository<{ id: string; data: string }>("characters")
                        .save({ id: entity.id, data: entity.data });
                } catch {
                    // a sheet that will not save is skipped, the card still lands
                }
            }
            const { __engine: _unused, ...card } = record as Record<string, unknown>;
            cards.push(card);
        }
        if (cards.length > 0) {
            useAppStore.getState().mergeCharacters(cards as never);
        }

        const byCharacter = new Map<string, ChatMessage[]>();
        for (const row of data.messages ?? []) {
            const characterId = (row.characterId || "").trim();
            // A message that does not say which character it belongs to cannot be
            // placed in a thread; the server only sends one it could place.
            if (!characterId || characterId === "unknown" || !row.content?.trim()) continue;
            const message: ChatMessage = {
                id: row.id,
                conversationId: `conv-${characterId}`,
                sessionId: "",
                authorId: row.role === "user" ? characterId : characterId,
                role: row.role,
                content: row.content,
                timestamp: Number(row.createdAt) || Date.now(),
            };
            const list = byCharacter.get(characterId) ?? [];
            list.push(message);
            byCharacter.set(characterId, list);
        }

        let messages = 0;
        for (const [characterId, list] of byCharacter) {
            useChatStore.getState().mergeThreadMessages(characterId, list);
            messages += list.length;
        }

        // Pull first, then hand the account anything this browser has. The
        // one-time upload ran before any character existed, so without this
        // a second device would still open an empty app.
        await migrateLocalData({ force: true });

        return { characters: cards.length, messages };
    } catch {
        return empty;
    }
}
