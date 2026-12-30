import { CharacterAggregate } from "../Aggregates";
import { CharacterProfile, CharacterAppearance, CharacterPersonality, CharacterVoiceProfile } from "../Entities";
import { PersonalityTrait } from "../ValueObjects";
import { CharacterPromptContextDto } from "../../Application/DTO/CharacterPromptContextDto";

export class CharacterContextBuilder {
    public buildPromptContext(
        character: CharacterAggregate,
        memories?: string[],
        _tokenLimit: number = 4096
    ): CharacterPromptContextDto {
        const identity = character.getIdentity();
        const profile = character.getProfile();
        const personality = character.getPersonality();
        const voice = character.getVoiceProfile();
        const emotionalSnapshot = character.getEmotionalSnapshot();

        const identityBlock = this.buildIdentityBlock(identity, profile);
        const appearanceBlock = this.buildAppearanceBlock(character.getAppearance());
        const personalityBlock = this.buildPersonalityBlock(personality, character.getGoals().motivations ?? []);
        const voiceBlock = this.buildVoiceBlock(voice);
        const memoryBlock = this.buildMemoryBlock(memories ?? []);

        const contextBlock = [identityBlock, appearanceBlock, personalityBlock, voiceBlock, memoryBlock].join("\n\n");
        const tokenCount = this.estimateTokens(contextBlock);

        return new CharacterPromptContextDto(
            identity.id.getValue(),
            {
                name: identity.name,
                title: identity.title,
                origin: identity.origin,
                age: identity.age
            },
            {
                traits: Array.from(personality.traits.values()).map((t) => {
                    const { name, score } = t.getValue();
                    return { name, score };
                }),
                moralAlignment: personality.moralAlignment.getValue(),
                quirks: personality.quirks.map((q) => q.getValue()),
                fears: personality.fears.map((f) => f.getValue()),
                desires: personality.desires.map((d) => d.getValue())
            },
            memories ?? [],
            {
                emotion: emotionalSnapshot.currentEmotion.getValue(),
                arousalLevel: emotionalSnapshot.arousalLevel
            },
            tokenCount,
            contextBlock
        );
    }

    private buildIdentityBlock(identity: { id: { getValue: () => string }; name: string; title: string; origin: string; age: string }, profile: CharacterProfile): string {
        // Everything the owner wrote at creation belongs in the sheet: without
        // these lines the model only knows the name, the origin and the traits,
        // and it invents the rest.
        const lines = [
            `Name: ${identity.name}`,
            `Title: ${identity.title}`,
            `Origin: ${identity.origin}`,
            `Age: ${identity.age}`,
            `Tagline: ${profile.tagline}`,
            `Occupation: ${profile.occupation}`
        ];

        const description = (profile.description ?? "").trim();
        if (description) {
            lines.push("", `Who they are, in the owner's own words:\n${description}`);
        }

        const socialLife = (profile.socialLife ?? "").trim();
        if (socialLife) {
            lines.push("", `Their life around other people:\n${socialLife}`);
        }

        const biography = (profile.biography ?? "").trim();
        if (biography) {
            lines.push("", `Their story so far:\n${biography}`);
        }

        const openingMessage = (profile.openingMessage ?? "").trim();
        if (openingMessage) {
            lines.push(
                "",
                `The first thing you said to them: "${openingMessage}"`,
                "That line is already in the conversation. If they ask what you said first, quote it instead of inventing a new one."
            );
        }

        return lines.join("\n");
    }

    /**
     * How they look, in the words the owner typed when they made them. The
     * model needs this to answer "what are you wearing" or to describe
     * themselves; without it, appearance lived only in the portrait prompt.
     */
    private buildAppearanceBlock(appearance: CharacterAppearance): string {
        const lines: string[] = [];
        const visual = (appearance.visualDescription ?? "").trim();
        if (visual) lines.push(`How they look: ${visual}`);
        const clothing = appearance.clothingStyle?.getValue?.() ?? "";
        if (clothing && clothing !== "casual") lines.push(`Clothing: ${clothing}`);
        const marks = (appearance.distinguishingMarks ?? "").trim();
        if (marks) lines.push(`Distinguishing marks: ${marks}`);
        return lines.join("\n");
    }

    private buildPersonalityBlock(personality: CharacterPersonality, interests: string[] = []): string {
        const traits = Array.from(personality.traits.values())
            .map((t: PersonalityTrait) => {
                const { name, score } = t.getValue();
                return `- ${name}: ${score.toFixed(2)}`;
            })
            .join("\n");

        const lines = [
            `Moral Alignment: ${personality.moralAlignment.getValue()}`,
            `Traits:\n${traits}`
        ];

        const wanted = interests.map((i) => (i ?? "").trim()).filter(Boolean);
        if (wanted.length > 0) {
            lines.push(`Interests: ${wanted.join(", ")}`);
        }

        const quirks = personality.quirks.map((q) => q.getValue()).filter(Boolean);
        if (quirks.length > 0) lines.push(`Quirks: ${quirks.join(", ")}`);
        const fears = personality.fears.map((f) => f.getValue()).filter(Boolean);
        if (fears.length > 0) lines.push(`Fears: ${fears.join(", ")}`);
        const desires = personality.desires.map((d) => d.getValue()).filter(Boolean);
        if (desires.length > 0) lines.push(`Desires: ${desires.join(", ")}`);

        return lines.join("\n");
    }

    private buildVoiceBlock(voice: CharacterVoiceProfile): string {
        const dialectNotes = voice.dialectNotes.map((d) => d.getValue()).join(", ");

        return [
            // The voice the owner picked at creation was saved as the speech
            // tempo; naming it here is what makes the character sound like it.
            `Speaking style: ${voice.speechTempo || "normal"}`,
            `Tone: ${voice.tone.getValue()}`,
            `Pitch: ${voice.pitch}`,
            `Tempo: ${voice.speechTempo}`,
            `Vocabulary Level: ${voice.vocabularyLevel.getValue()}`,
            `Dialect Notes: ${dialectNotes}`
        ].join("\n");
    }

    private buildMemoryBlock(memories: string[]): string {
        if (memories.length === 0) {
            return "Recent Memories: None";
        }

        return `Recent Memories:\n${memories.map((m, i) => `${i + 1}. ${m}`).join("\n")}`;
    }

    private estimateTokens(text: string): number {
        return Math.ceil(text.length / 4);
    }
}
