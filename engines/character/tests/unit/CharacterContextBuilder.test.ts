import { describe, it, expect } from "vitest";
import { CharacterAggregateFactory } from "../../src/Domain/Services/CharacterAggregateFactory";
import { CharacterContextBuilder } from "../../src/Domain/Services/CharacterContextBuilder";

function makeAggregate(overrides: Record<string, unknown> = {}) {
    return CharacterAggregateFactory.createFromTemplate({
        name: "Huda",
        title: "Book restorer",
        origin: "Mansoura",
        age: "29",
        biography: "Left the academy after a fire in the archive.",
        tagline: "Quiet, careful hands.",
        occupation: "Restorer",
        publicNotes: "",
        description: "She talks slowly and notices everything you do not say.",
        socialLife: "Works alone, calls her sister every Friday.",
        openingMessage: "You came back. I kept the book on the table.",
        visualDescription: "",
        avatarUri: "",
        clothingStyle: "casual",
        distinguishingMarks: "",
        tone: "calm",
        pitch: 1,
        speechTempo: "soft",
        vocabularyLevel: 0.5,
        dialectNotes: [],
        knownFacts: [],
        expertiseAreas: [],
        blindSpots: [],
        activeGoals: [],
        motivations: [],
        schedule: [],
        fallbackBehavior: "idle",
        skillMatrix: [],
        inventoryItems: [],
        affinityMap: [],
        currentEmotion: "neutral",
        arousalLevel: 0.5,
        interactionCount: 0,
        evolutionStage: "initial",
        allowedActions: [],
        toolAccess: "user",
        privateBoundaries: [],
        accessControlList: [],
        currentLocation: "unknown",
        characterStatus: "active",
        energyLevel: 1,
        moralAlignment: "neutral",
        quirks: [],
        fears: [],
        desires: [],
        traits: [{ name: "Gentle", score: 0.8 }],
        ...overrides
    } as never);
}

describe("CharacterContextBuilder", () => {
    it("carries the owner's description, social life, backstory and opening line into the prompt", () => {
        const context = new CharacterContextBuilder().buildPromptContext(makeAggregate()).contextBlock;

        expect(context).toContain("She talks slowly and notices everything you do not say.");
        expect(context).toContain("Works alone, calls her sister every Friday.");
        expect(context).toContain("Left the academy after a fire in the archive.");
        expect(context).toContain("You came back. I kept the book on the table.");
        expect(context).toContain("Gentle");
    });

    it("leaves empty fields out instead of writing empty headings", () => {
        const context = new CharacterContextBuilder()
            .buildPromptContext(makeAggregate({ description: "", socialLife: "", openingMessage: "" }))
            .contextBlock;

        expect(context).not.toContain("in the owner's own words");
        expect(context).not.toContain("Their life around other people");
        expect(context).not.toContain("The first thing you said to them");
        expect(context).toContain("Left the academy after a fire in the archive.");
    });
});
