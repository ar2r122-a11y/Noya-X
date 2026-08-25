import { describe, it, expect } from "vitest";
import { parseMessageSegments } from "./parseMessageSegments";

describe("parseMessageSegments", () => {
    it("should parse action expressions between asterisks", () => {
        const segments = parseMessageSegments("Hello *smiles warmly* world");
        expect(segments).toHaveLength(3);
        expect(segments[0]).toEqual({ type: "dialogue", content: "Hello " });
        expect(segments[1]).toEqual({ type: "action", content: "smiles warmly" });
        expect(segments[2]).toEqual({ type: "dialogue", content: " world" });
    });

    it("should handle multiple action expressions", () => {
        const segments = parseMessageSegments("*looks away* Then *frowns* and leaves.");
        expect(segments).toHaveLength(4);
        expect(segments[0]).toEqual({ type: "action", content: "looks away" });
        expect(segments[1]).toEqual({ type: "dialogue", content: " Then " });
        expect(segments[2]).toEqual({ type: "action", content: "frowns" });
        expect(segments[3]).toEqual({ type: "dialogue", content: " and leaves." });
    });

    it("should handle unmatched asterisks as dialogue", () => {
        const segments = parseMessageSegments("Hello *unmatched world");
        expect(segments).toHaveLength(2);
        expect(segments[0]).toEqual({ type: "dialogue", content: "Hello " });
        expect(segments[1]).toEqual({ type: "dialogue", content: "*unmatched world" });
    });

    it("should return empty array for null/undefined", () => {
        expect(parseMessageSegments(null as any)).toEqual([]);
        expect(parseMessageSegments(undefined as any)).toEqual([]);
        expect(parseMessageSegments("")).toEqual([]);
    });
});
