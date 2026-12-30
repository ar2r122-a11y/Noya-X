import { describe, it, expect, beforeEach } from "vitest";
import { createBrowserStorageEngine } from "./engine/BrowserStorageEngine";
import { CharacterEngine } from "@nova-x-ai/character";
import { CharacterRepositoryImpl, CharacterContextBuilder } from "@nova-x-ai/character";
import type { IEventBus } from "@nova-x-ai/core";

class MemoryStorage {
    private store = new Map<string, string>();
    getItem(key: string) { return this.store.has(key) ? (this.store.get(key) as string) : null; }
    setItem(key: string, value: string) { this.store.set(key, value); }
    removeItem(key: string) { this.store.delete(key); }
}

const FIELD_VALUES = {
    name: "Zeynab Farouk",
    about: "She keeps a notebook of every promise anyone made her.",
    social: "Works nights at a print shop with two friends, Sami and Rania.",
    story: "Left Alexandria at nineteen with one suitcase and a broken radio.",
    background: "city",
    opening: "You are late, and I already ordered for you.",
    trait: "patient",
    voice: "soft",
    interests: "music, walking",
    age: "31",
    origin: "cairo",
    look: "warm",
    style: "noir",
    hair: "curly",
    hairColor: "black",
    imagePrompt: "candlelight, film grain",
};

async function buildPromptFor(values: typeof FIELD_VALUES): Promise<string> {
    (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
    const storage = createBrowserStorageEngine();
    const repo = new CharacterRepositoryImpl(storage);
    const engine = new CharacterEngine(storage.eventBus as IEventBus, repo, new CharacterContextBuilder());
    await engine.initialize();
    await engine.createCharacter({
        name: values.name,
        title: values.name,
        biography: `${values.story} — city`,
        tagline: "Night shift, no small talk.",
        occupation: "",
        age: values.age,
        origin: values.origin,
        gender: "",
        role: "",
        language: "",
        dialectNotes: [],
        tags: [values.style, values.look],
        // Built the way the create form builds it, so the test measures the
        // real payload and not a hand-made one.
        visualDescription: [
            values.about,
            `${values.style} portrait`,
            `${values.hairColor} ${values.hair} hair`,
            `${values.look} expression`,
            values.origin,
            `${values.age} years old`,
        ].join(", "),
        clothingStyle: "casual",
        distinguishingMarks: "",
        skinTone: "",
        faceCharacteristics: values.look,
        bodyType: "",
        bodySize: "",
        height: "",
        hairStyle: values.hair,
        hairLength: "",
        hairColor: values.hairColor,
        eyeCharacteristics: values.look,
        eyeColor: "",
        accessories: [],
        personalityDescription: values.about,
        speakingStyle: values.voice,
        tone: values.look,
        interests: values.interests.split(",").map((i) => i.trim()),
        likes: [],
        dislikes: [],
        background: `${values.story}\n${values.social}`,
        relationshipStyle: values.social,
        goals: [],
        customInstructions: "",
        moralAlignment: "True Neutral",
        quirks: [],
        fears: [],
        desires: [],
        traits: [values.trait, values.look].filter(Boolean).map((name) => ({ name, score: 0.8 })),
        ownerId: "owner-test",
        claims: { roles: ["user"], permissions: ["create"] },
        description: values.about,
        socialLife: values.social,
        openingMessage: values.opening,
    } as any);

    const all = await repo.getAll();
    const created = all.find((c) => c.getName() === values.name)!;
    const dto = new CharacterContextBuilder().buildPromptContext(created);
    return dto.contextBlock;
}

describe("character creation fields reach the model prompt", () => {
    let prompt = "";
    beforeEach(async () => { prompt = await buildPromptFor(FIELD_VALUES); });

    it("prints the block for inspection", () => {
        console.log("=== PROMPT ===\n" + prompt);
        expect(prompt.length).toBeGreaterThan(0);
    });

    const cases: Array<[string, string]> = [
        ["name", FIELD_VALUES.name],
        ["description (about)", FIELD_VALUES.about],
        ["social life", FIELD_VALUES.social],
        ["backstory", FIELD_VALUES.story],
        ["opening message", FIELD_VALUES.opening],
        ["trait", FIELD_VALUES.trait],
        ["age", FIELD_VALUES.age],
        ["interests", "music"],
        ["speaking style", "soft"],
        ["look", "warm"],
        ["hair", FIELD_VALUES.hair],
        ["hair color", FIELD_VALUES.hairColor],
        ["style", "noir"],
        ["origin", FIELD_VALUES.origin],
    ];
    for (const [label, value] of cases) {
        it(`carries the ${label}`, () => { expect(prompt).toContain(value); });
    }
});
