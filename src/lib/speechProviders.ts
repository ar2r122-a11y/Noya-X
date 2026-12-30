/**
 * Speech synthesis shared by the Worker route and the dev/preview route.
 * The browser posts text to `/api/ai/speech`; the key stays server-side.
 */

export interface SpeechEnv {
    FISH_AUDIO_API_KEY?: string;
    FISH_VOICE_ID?: string;
    EROQ_API_KEY?: string;
    EROQ_VOICE_MODEL?: string;
    EROQ_VOICE_ID?: string;
}

export interface SpeechRequest {
    text: string;
    provider?: string;
    /** Stage direction (*leans in*) used to steer tone, never spoken. */
    direction?: string;
    /** Explicit provider voice id. Usually the style below is what the app sends. */
    voice?: string;
    /**
     * The choice from "How do they speak?" (soft, playful, direct, low). It used
     * to stop at the browser, so every character was read in the same default
     * voice; it now travels with the request and steers delivery.
     */
    voiceStyle?: string;
    model?: string;
}

export interface SpeechResult {
    ok: boolean;
    status: number;
    audio?: ArrayBuffer;
    contentType?: string;
    provider: string;
    error?: string;
}

const FISH_BASE = "https://api.fish.audio/v1/tts";
// The account runs on free credit, so paid tiers answer 402; try the free
// models first and keep the paid one as the last resort.
const FISH_MODELS = ["s2.1-pro-free", "s1-free", "s3-pro"];
/** Egyptian Arabic voices published on fish.audio; override with FISH_VOICE_ID. */
const FISH_DEFAULT_VOICE = "893c2973de224346aa474f78fbe7ec6a"; // Farida, Egyptian Arabic
const EROQ_BASE = "https://eroq.ai/v1";
const DEFAULT_MODEL = "eroq-voice-one";
const DEFAULT_VOICE = "aria";

/**
 * What each of the four voice choices sounds like, in terms the engines accept:
 * a pace for Fish (which only takes prosody) and a delivery note for Eroq
 * (which reads free-text instructions).
 */
export interface VoiceStyleDelivery {
    /**
     * Free Fish models refuse a pace override (the request comes back 400), so
     * the style is carried by the voice chosen for it. Engines that take a
     * free-text delivery note still get one.
     */
    readonly instruction: string;
}

export const VOICE_STYLES: Record<string, VoiceStyleDelivery> = {
    soft: { instruction: "Speak softly, low and close, unhurried, warm." },
    playful: { instruction: "Speak brightly and quickly, with a light teasing smile." },
    direct: { instruction: "Speak plainly and evenly, no padding, no rising sing-song." },
    low: { instruction: "Speak quietly and deliberately, low in the chest, with short pauses." }
};

export function voiceStyleOf(value?: string): string | null {
    const key = (value ?? "").trim().toLowerCase();
    return key in VOICE_STYLES ? key : null;
}

/** A style-specific voice id, when one has been configured for this engine. */
function styleVoiceId(env: SpeechEnv, prefix: string, style: string | null): string | undefined {
    if (!style) return undefined;
    const value = (env as unknown as Record<string, unknown>)[`${prefix}_${style.toUpperCase()}`];
    return typeof value === "string" && value.trim() ? value : undefined;
}

export function speechStatus(env: SpeechEnv): Record<string, boolean> {
    return { fish: Boolean(env.FISH_AUDIO_API_KEY), eroq: Boolean(env.EROQ_API_KEY) };
}

async function viaFish(request: SpeechRequest, env: SpeechEnv): Promise<SpeechResult> {
    if (!env.FISH_AUDIO_API_KEY) return { ok: false, status: 503, provider: "none", error: "fish-not-configured" };
    const style = voiceStyleOf(request.voiceStyle);
    const referenceId =
        request.voice || styleVoiceId(env, "FISH_VOICE_ID", style) || env.FISH_VOICE_ID || FISH_DEFAULT_VOICE;
    const models = request.model ? [request.model] : FISH_MODELS;
    const errors: string[] = [];
    let lastError = "fish-failed";
    let lastStatus = 502;

    for (const model of models) {
        const response = await fetch(FISH_BASE, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env.FISH_AUDIO_API_KEY}`,
                "Content-Type": "application/json",
                model,
            },
            body: JSON.stringify({
                text: request.text,
                reference_id: referenceId,
                format: "mp3",
                // The stage direction steers delivery; it is never part of the text.
                prosody: { volume: 0, normalize_loudness: Boolean(request.direction) },
            }),
        });
        if (!response.ok) {
            const detail = await response.text().catch(() => "");
            lastStatus = response.status;
            errors.push(`${model}:${response.status}${detail ? ` ${detail.slice(0, 120)}` : ""}`);
            lastError = errors.join(" | ");
            // 402 means the tier is paid: move to the next (free) model.
            continue;
        }
        const audio = await response.arrayBuffer();
        if (!audio.byteLength) {
            lastError = "fish-empty";
            continue;
        }
        return { ok: true, status: 200, audio, contentType: "audio/mpeg", provider: `fish:${model}` };
    }
    return { ok: false, status: lastStatus, provider: "fish", error: lastError };
}

export async function synthesize(request: SpeechRequest, env: SpeechEnv): Promise<SpeechResult> {
    const only = request.provider && request.provider !== "auto" ? request.provider : null;
    let fishError: string | undefined;
    if (env.FISH_AUDIO_API_KEY && (!only || only === "fish")) {
        const fish = await viaFish(request, env);
        if (fish.ok) return fish;
        // fall through to Eroq when Fish is down
        fishError = fish.error;
    }
    if (!env.EROQ_API_KEY || (only && only !== "eroq")) {
        return { ok: false, status: 503, provider: "none", error: fishError ? `fish:${fishError}` : "no-speech-provider" };
    }
    const model = request.model || env.EROQ_VOICE_MODEL || DEFAULT_MODEL;
    const style = voiceStyleOf(request.voiceStyle);
    const voice =
        request.voice || styleVoiceId(env, "EROQ_VOICE_ID", style) || env.EROQ_VOICE_ID || DEFAULT_VOICE;
    const instructions = [style ? VOICE_STYLES[style].instruction : "", request.direction ?? ""]
        .filter((part) => part.trim().length > 0)
        .join(" ");

    try {
        const response = await fetch(`${EROQ_BASE}/audio/speech`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env.EROQ_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model,
                voice,
                input: request.text,
                instructions: instructions || undefined,
                response_format: "mp3",
            }),
        });
        if (!response.ok) {
            // Carry the Fish reason too: when a voice id is refused the Eroq
            // fallback fails as well, and only the first error explains why.
            const detail = await response.text().catch(() => "");
            return {
                ok: false,
                status: response.status,
                provider: "eroq",
                error: `eroq-${response.status}${detail ? ` ${detail.slice(0, 160)}` : ""}${fishError ? ` (fish:${fishError})` : ""}`
            };
        }
        const audio = await response.arrayBuffer();
        if (!audio.byteLength) {
            return { ok: false, status: 502, provider: "eroq", error: "eroq-empty" };
        }
        return {
            ok: true,
            status: 200,
            audio,
            contentType: response.headers.get("content-type") ?? "audio/mpeg",
            provider: "eroq",
        };
    } catch (error) {
        return {
            ok: false,
            status: 502,
            provider: "eroq",
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
