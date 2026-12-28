import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Character } from "./CharacterStore";

/**
 * Story state: one storyline per character, told in chapters that open as the
 * conversation moves forward. Stored locally so a chapter survives a reload.
 */

export type ChapterStatus = "locked" | "open" | "done";

export interface StoryChapter {
    id: string;
    order: number;
    title: string;
    hook: string;
    sceneTitle: string;
    sceneDescription: string;
    location: string;
    status: ChapterStatus;
    unlockAtTurn: number;
}

export interface CharacterStory {
    characterId: string;
    title: string;
    premise: string;
    turns: number;
    currentChapterId: string | null;
    chapters: StoryChapter[];
}

const OPEN_AT = [0, 4, 10, 18, 28];

function placeOf(character: Partial<Character>) {
    const text = `${character.description ?? ""} ${character.personality?.background ?? ""}`.toLowerCase();
    if (text.includes("neon") || text.includes("city")) return "Neon city, after midnight";
    if (text.includes("academy") || text.includes("library")) return "The old academy, west wing";
    if (text.includes("coast") || text.includes("sea") || text.includes("shore")) return "The coast road, blue hour";
    return "Somewhere between two messages";
}

function interestOf(character: Partial<Character>) {
    const list = character.personality?.interests ?? [];
    return list.length ? String(list[0]).toLowerCase() : "the thing they never explain";
}

export function buildChapters(character: Partial<Character>): StoryChapter[] {
    const name = character.name || "They";
    const place = placeOf(character);
    const interest = interestOf(character);
    const trait = character.personality?.traits?.[0];
    const traitName = typeof trait === "string" ? trait : (trait as { name?: string } | undefined)?.name;

    const blueprint = [
        {
            title: "First contact",
            hook: `They answer, but not the question you actually asked.`,
            sceneTitle: "The first message",
            sceneDescription: `${name} opens with something small. The room is quiet, and they are waiting to see what you do with it.`,
        },
        {
            title: "What they left out",
            hook: `A name they refuse to say out loud.`,
            sceneTitle: "An unfinished sentence",
            sceneDescription: `${name} starts a story about ${interest} and stops halfway. Something in it still costs them.`,
        },
        {
            title: "A door left open",
            hook: `Someone else knows ${name} better than they admit.`,
            sceneTitle: "The other side of the door",
            sceneDescription: `A message arrives that ${name} does not want to answer in front of you.`,
        },
        {
            title: "What it costs",
            hook: `Choosing you means giving something up.`,
            sceneTitle: "The trade",
            sceneDescription: `${name} has to decide what to keep and what to walk away from, and says it plainly for the first time.`,
        },
        {
            title: "The last message",
            hook: `The thing that was missing is finally said.`,
            sceneTitle: "After",
            sceneDescription: `${name} says the part they have been circling since the first message${traitName ? `, ${String(traitName).toLowerCase()} to the end` : ""}.`,
        },
    ];

    return blueprint.map((chapter, index) => ({
        id: `ch-${index + 1}`,
        order: index + 1,
        title: chapter.title,
        hook: chapter.hook,
        sceneTitle: chapter.sceneTitle,
        sceneDescription: chapter.sceneDescription,
        location: place,
        status: index === 0 ? "open" : "locked",
        unlockAtTurn: OPEN_AT[index],
    }));
}

interface StoryState {
    stories: Record<string, CharacterStory>;
    ensureStory: (character: Partial<Character> & { id: string }) => void;
    recordTurn: (characterId: string) => void;
    openChapter: (characterId: string, chapterId: string) => void;
    resetStory: (characterId: string) => void;
}

function nextChapter(chapters: StoryChapter[], turns: number) {
    return chapters.find((c) => c.status !== "done" && turns >= c.unlockAtTurn) ?? null;
}

function applyTurns(chapters: StoryChapter[], turns: number) {
    const opened = chapters
        .filter((c) => turns >= c.unlockAtTurn)
        .sort((a, b) => a.order - b.order);
    const current = opened[opened.length - 1];
    return chapters.map((chapter) => {
        if (chapter.order < (current?.order ?? 0)) return { ...chapter, status: "done" as ChapterStatus };
        if (chapter.id === current?.id) return { ...chapter, status: "open" as ChapterStatus };
        return { ...chapter, status: "locked" as ChapterStatus };
    });
}

export const useStoryStore = create<StoryState>()(
    persist(
        (set, get) => ({
            stories: {},

            ensureStory: (character) => {
                if (!character?.id) return;
                const existing = get().stories[character.id];
                if (existing) return;
                const chapters = buildChapters(character);
                const story: CharacterStory = {
                    characterId: character.id,
                    title: `${character.name || "Their"} story`,
                    premise: chapters[0].sceneDescription,
                    turns: 0,
                    currentChapterId: chapters[0].id,
                    chapters,
                };
                set((state) => ({ stories: { ...state.stories, [character.id]: story } }));
            },

            recordTurn: (characterId) => {
                const story = get().stories[characterId];
                if (!story) return;
                const turns = story.turns + 1;
                const chapters = applyTurns(story.chapters, turns);
                const current = nextChapter(chapters, turns);
                set((state) => ({
                    stories: {
                        ...state.stories,
                        [characterId]: {
                            ...story,
                            turns,
                            chapters,
                            currentChapterId: current?.id ?? story.currentChapterId,
                        },
                    },
                }));
            },

            openChapter: (characterId, chapterId) => {
                const story = get().stories[characterId];
                if (!story) return;
                set((state) => ({
                    stories: {
                        ...state.stories,
                        [characterId]: {
                            ...story,
                            currentChapterId: chapterId,
                            chapters: story.chapters.map((c) =>
                                c.id === chapterId && c.status === "locked" ? { ...c, status: "open" } : c
                            ),
                        },
                    },
                }));
            },

            resetStory: (characterId) => {
                set((state) => {
                    const next = { ...state.stories };
                    delete next[characterId];
                    return { stories: next };
                });
            },
        }),
        { name: "nova-x-story" }
    )
);

export function currentChapterOf(story?: CharacterStory | null) {
    if (!story) return null;
    return story.chapters.find((c) => c.id === story.currentChapterId) ?? story.chapters.find((c) => c.status === "open") ?? null;
}
