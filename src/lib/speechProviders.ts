/**
 * Speech synthesis shared by the Worker route and the dev/preview route.
 * The browser posts text to `/api/ai/speech`; the key stays server-side.
 */

export interface SpeechEnv {
    EROQ_API_KEY?: string;
    EROQ_VOICE_MODEL?: string;
    EROQ_VOICE_ID?: string;
}

export interface SpeechRequest {
    text: string;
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

const EROQ_BASE = "https://eroq.ai/v1";
const DEFAULT_MODEL = "eroq-voice-one";
const DEFAULT_VOICE = "noya-warm";

export function speechStatus(env: SpeechEnv): Record<string, boolean> {
    return { eroq: Boolean(env.EROQ_API_KEY) };
}

export async function synthesize(request: SpeechRequest, env: SpeechEnv): Promise<SpeechResult> {
    if (!env.EROQ_API_KEY) {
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
