import { describe, it, expect, vi, afterEach } from "vitest";
import { synthesize, voiceStyleOf, VOICE_STYLES } from "./speechProviders";

function audioResponse() {
    return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
}

function sentBody(fetchMock: ReturnType<typeof vi.fn>) {
    return JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
}

describe("speech voice style", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("recognises the four choices from the creator and ignores anything else", () => {
        expect(voiceStyleOf("Soft")).toBe("soft");
        expect(voiceStyleOf("low")).toBe("low");
        expect(voiceStyleOf("normal")).toBeNull();
        expect(voiceStyleOf(undefined)).toBeNull();
    });

    it("never sends a pace override to Fish, which refuses one", async () => {
        const fetchMock = vi.fn(async () => audioResponse());
        vi.stubGlobal("fetch", fetchMock);

        await synthesize({ text: "hello", voiceStyle: "low" }, { FISH_AUDIO_API_KEY: "key" });
        const body = sentBody(fetchMock);
        expect(body.prosody.speed).toBeUndefined();
        expect(body.reference_id).toBe("893c2973de224346aa474f78fbe7ec6a");
    });

    it("uses a style voice id when one is configured", async () => {
        const fetchMock = vi.fn(async () => audioResponse());
        vi.stubGlobal("fetch", fetchMock);

        await synthesize({ text: "hello", voiceStyle: "playful" }, { FISH_AUDIO_API_KEY: "key", FISH_VOICE_ID_PLAYFUL: "voice-playful" } as never);
        expect(sentBody(fetchMock).reference_id).toBe("voice-playful");
    });

    it("sends the chosen style to Eroq as a delivery instruction", async () => {
        const fetchMock = vi.fn(async () => audioResponse());
        vi.stubGlobal("fetch", fetchMock);

        await synthesize({ text: "hello", voiceStyle: "soft", direction: "leans in" }, { EROQ_API_KEY: "key" });
        const body = sentBody(fetchMock);
        expect(body.instructions).toContain("softly");
        expect(body.instructions).toContain("leans in");
    });

    it("leaves delivery at the default when no style was chosen", async () => {
        const fetchMock = vi.fn(async () => audioResponse());
        vi.stubGlobal("fetch", fetchMock);

        await synthesize({ text: "hello" }, { FISH_AUDIO_API_KEY: "key" });
        expect(sentBody(fetchMock).prosody.speed).toBeUndefined();
        expect(VOICE_STYLES.playful.instruction).toContain("brightly");
    });
});
