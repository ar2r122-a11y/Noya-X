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
    voice?: string;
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

export function speechStatus(env: SpeechEnv): Record<string, boolean> {
    return { fish: Boolean(env.FISH_AUDIO_API_KEY), eroq: Boolean(env.EROQ_API_KEY) };
}

async function viaFish(request: SpeechRequest, env: SpeechEnv): Promise<SpeechResult> {
    if (!env.FISH_AUDIO_API_KEY) return { ok: false, status: 503, provider: "none", error: "fish-not-configured" };
    const referenceId = request.voice || env.FISH_VOICE_ID || FISH_DEFAULT_VOICE;
    const models = request.model ? [request.model] : FISH_MODELS;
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
                prosody: { speed: 1, volume: 0, normalize_loudness: Boolean(request.direction) },
            }),
        });
        if (!response.ok) {
            lastStatus = response.status;
            lastError = `fish-${model}-${response.status}`;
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
    if (env.FISH_AUDIO_API_KEY && (!only || only === "fish")) {
        const fish = await viaFish(request, env);
        if (fish.ok) return fish;
        // fall through to Eroq when Fish is down
    }
    if (!env.EROQ_API_KEY || (only && only !== "eroq")) {
        return { ok: false, status: 503, provider: "none", error: "no-speech-provider" };
    }
    const model = request.model || env.EROQ_VOICE_MODEL || DEFAULT_MODEL;
    const voice = request.voice || env.EROQ_VOICE_ID || DEFAULT_VOICE;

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
                instructions: request.direction || undefined,
                response_format: "mp3",
            }),
        });
        if (!response.ok) {
            return { ok: false, status: response.status, provider: "eroq", error: `eroq-${response.status}` };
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
