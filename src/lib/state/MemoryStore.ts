import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * What a character remembers after the conversation grows past the context
 * window: a short summary of what already happened, refreshed every few turns
 * and sent back as system context on the next visit.
 */
export interface CharacterMemory {
    characterId: string;
    summary: string;
    turns: number;
    updatedAt: number;
}

interface MemoryState {
    memories: Record<string, CharacterMemory>;
    setMemory: (characterId: string, summary: string, turns: number) => void;
    getMemory: (characterId: string) => CharacterMemory | undefined;
    clearMemory: (characterId: string) => void;
}

export const useMemoryStore = create<MemoryState>()(
    persist(
        (set, get) => ({
            memories: {},
            setMemory: (characterId, summary, turns) =>
                set((state) => ({
                    memories: {
                        ...state.memories,
                        [characterId]: { characterId, summary, turns, updatedAt: Date.now() },
                    },
                })),
            getMemory: (characterId) => get().memories[characterId],
            clearMemory: (characterId) =>
                set((state) => {
                    const next = { ...state.memories };
                    delete next[characterId];
                    return { memories: next };
                }),
        }),
        { name: "nova-x-memory" }
    )
);

/** Asks the chat route for a compact recap of the conversation so far. */
export async function summarizeConversation(
    characterName: string,
    lines: Array<{ role: string; content: string }>
): Promise<string | null> {
    const transcript = lines
        .map((line) => `${line.role === "user" ? "User" : characterName}: ${line.content}`)
        .join("\n")
        .slice(-6000);

    try {
        const response = await fetch("/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                messages: [
                    {
                        role: "system",
                        content:
                            "You keep a character's memory. Summarise what happened between the user and this character in at most five short lines, third person, keeping names, promises, places and anything emotional. No preamble.",
                    },
                    { role: "user", content: transcript },
                ],
            }),
        });
        if (!response.ok) return null;
        const data = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
        };
        const summary = data.choices?.[0]?.message?.content?.trim();
        return summary || null;
    } catch {
        return null;
    }
}
