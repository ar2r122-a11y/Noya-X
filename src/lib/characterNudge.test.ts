import { describe, it, expect } from "vitest";
import { NUDGE_AFTER_MS, NUDGE_COOLDOWN_MS, buildNudgeRequest, cleanNudge, quietHours, shouldNudge } from "./characterNudge";

const now = 1_800_000_000_000;
const herLine = { id: "m1", role: "assistant", content: "سيبه هناك", timestamp: now - NUDGE_AFTER_MS - 1000 };
const hisLine = { id: "m2", role: "user", content: "طيب", timestamp: now - NUDGE_AFTER_MS - 500 };

describe("the character writing first", () => {
    it("speaks after eight quiet hours when the last word was hers", () => {
        expect(shouldNudge({ characterId: "c1", characterName: "Huda", messages: [herLine] }, now)).toBe(true);
    });

    it("stays quiet before eight hours", () => {
        const fresh = { ...herLine, timestamp: now - NUDGE_AFTER_MS + 1000 };
        expect(shouldNudge({ characterId: "c1", characterName: "Huda", messages: [fresh] }, now)).toBe(false);
    });

    it("never answers a question that is still waiting", () => {
        expect(shouldNudge({ characterId: "c1", characterName: "Huda", messages: [herLine, hisLine] }, now)).toBe(false);
    });

    it("writes at most once a day", () => {
        const sentAt = { c1: now - NUDGE_COOLDOWN_MS + 1000 };
        expect(shouldNudge({ characterId: "c1", characterName: "Huda", messages: [herLine] }, now, sentAt)).toBe(false);
        const yesterday = { c1: now - NUDGE_COOLDOWN_MS - 1000 };
        expect(shouldNudge({ characterId: "c1", characterName: "Huda", messages: [herLine] }, now, yesterday)).toBe(true);
    });

    it("says nothing without a conversation", () => {
        expect(shouldNudge({ characterId: null, characterName: null, messages: [] }, now)).toBe(false);
    });

    it("counts the quiet in hours", () => {
        expect(quietHours(now - NUDGE_AFTER_MS, now)).toBe(8);
    });

    it("builds a request in her voice with the recent turns", () => {
        const request = buildNudgeRequest("Huda", { description: "بتتكلم ببطء" }, [herLine, hisLine], 9);
        expect(request.messages[0].role).toBe("system");
        expect(request.messages[0].content).toContain("You are Huda");
        expect(request.messages[0].content).toContain("9 hours");
        expect(request.messages.slice(1)).toEqual([
            { role: "assistant", content: "سيبه هناك" },
            { role: "user", content: "طيب" },
        ]);
    });

    it("drops empty answers, refusals and role prefixes", () => {
        expect(cleanNudge("")).toBeNull();
        expect(cleanNudge("   ")).toBeNull();
        expect(cleanNudge("I'm sorry, but I can't do that.")).toBeNull();
        expect(cleanNudge("As an AI language model I cannot")).toBeNull();
        expect(cleanNudge("Huda: إزيك")).toBeNull();
        expect(cleanNudge('"إزيك، وحشتني"')).toBe("إزيك، وحشتني");
        expect(cleanNudge("*I lean in closer*\n\nEverything alright?")).toBe("Everything alright?");
    });

    it("keeps a long answer to something sendable", () => {
        const long = cleanNudge("ا".repeat(900));
        expect(long && long.length).toBeLessThanOrEqual(401);
    });
});
