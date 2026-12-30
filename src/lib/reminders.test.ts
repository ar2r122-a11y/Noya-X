import { describe, it, expect } from "vitest";
import { DAY_MS, dueReminders, waitedFor } from "./reminders";

const now = 1_800_000_000_000;
const characterLine = { id: "m1", role: "assistant", content: "لسه مستنياك", timestamp: now - DAY_MS - 1000 };
const userLine = { id: "m2", role: "user", content: "هاجي بكرة", timestamp: now - DAY_MS - 500 };

describe("unanswered-message reminders", () => {
    it("nudges when the last word was theirs and a day has passed", () => {
        const due = dueReminders({ characterId: "c1", characterName: "Huda", messages: [characterLine] }, now);
        expect(due).toHaveLength(1);
        expect(due[0]).toMatchObject({ characterId: "c1", characterName: "Huda", preview: "لسه مستنياك" });
    });

    it("stays quiet when you had the last word", () => {
        expect(dueReminders({ characterId: "c1", characterName: "Huda", messages: [characterLine, userLine] }, now)).toHaveLength(0);
    });

    it("stays quiet inside the first day", () => {
        const fresh = { ...characterLine, timestamp: now - DAY_MS + 1000 };
        expect(dueReminders({ characterId: "c1", characterName: "Huda", messages: [fresh] }, now)).toHaveLength(0);
    });

    it("never nags twice about the same message", () => {
        const due = dueReminders({ characterId: "c1", characterName: "Huda", messages: [characterLine] }, now, {
            m1: now,
        });
        expect(due).toHaveLength(0);
    });

    it("nudges again when they write something new", () => {
        const newer = { ...characterLine, id: "m9", timestamp: now - DAY_MS - 10 };
        const due = dueReminders({ characterId: "c1", characterName: "Huda", messages: [characterLine, newer] }, now, {
            m1: now,
        });
        expect(due[0].id).toBe("reminder:m9");
    });

    it("says how long it has been", () => {
        expect(waitedFor(now - DAY_MS, now)).toBe("a day");
        expect(waitedFor(now - 3 * DAY_MS, now)).toBe("3 days");
    });

    it("has nothing to say about an empty conversation", () => {
        expect(dueReminders({ characterId: null, characterName: null, messages: [] }, now)).toHaveLength(0);
    });
});
