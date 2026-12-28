/**
 * Chat providers shared by the Worker route and the local dev/preview route.
 *
 * The browser only ever talks to `/api/ai/chat`; the keys stay here. Providers
 * are tried in order and the response is normalised to the OpenAI shape the
 * conversation engine already parses, so swapping a provider is an env change.
 */

export interface ChatEnv {
    MALIBU_API_KEY?: string;
    MALIBU_CHAT_MODEL?: string;
    EROQ_API_KEY?: string;
    EROQ_CHAT_MODEL?: string;
    OPENROUTER_API_KEY?: string;
    GOOGLE_AI_API_KEY?: string;
    GOOGLE_CHAT_MODEL?: string;
}

export interface ChatBody {
    provider?: string;
    model?: string;
    messages: Array<{ role: string; content: string }>;
    stream?: boolean;
    temperature?: number;
    max_tokens?: number;
}

export interface ChatResult {
    ok: boolean;
    status: number;
    data: unknown;
    provider: string;
}

const MALIBU_BASE = "https://api.malibu.tech/v1";
const MALIBU_DEFAULT_MODEL = "glm-5.3-flash-uncensored";
const EROQ_BASE = "https://eroq.ai/v1";
const EROQ_DEFAULT_MODELS = ["eroq-rp-plus"];
const GOOGLE_DEFAULT_MODEL = "gemini-3.5-flash-lite";

export function chatProviderStatus(env: ChatEnv): Record<string, boolean> {
    return {
        malibu: Boolean(env.MALIBU_API_KEY),
        eroq: Boolean(env.EROQ_API_KEY),
        openrouter: Boolean(env.OPENROUTER_API_KEY),
        google: Boolean(env.GOOGLE_AI_API_KEY),
    };
}


const ARABIC = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

/**
 * Reply in the language of the user's own words: the last message that actually
 * carries letters decides, so a mixed or emoji-only message keeps the previous
 * language instead of flipping to English.
 */
export function languageOf(messages: Array<{ role: string; content: string }>): "ar" | "en" | null {
    for (let i = messages.length - 1; i >= 0; i--) {
        const message = messages[i];
        if (message.role !== "user") continue;
        const text = message.content ?? "";
        const arabic = ARABIC.test(text);
        const latin = LATIN.test(text);
        if (arabic && !latin) return "ar";
        if (latin && !arabic) return "en";
        if (arabic && latin) {
            // Mixed: the script with more letters wins.
            const arabicCount = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
            const latinCount = (text.match(/[A-Za-z]/g) ?? []).length;
            return arabicCount >= latinCount ? "ar" : "en";
        }
    }
    return null;
}

function withLanguageRule(body: ChatBody): ChatBody {
    const language = languageOf(body.messages);
    if (!language) return body;
    const rule =
        language === "ar"
            ? "Reply in Egyptian Arabic, in the same register the user wrote in. Never answer in English unless the user switches to it."
            : "Reply in English, in the same register the user wrote in. Never answer in another language unless the user switches to it.";
    const messages = [...body.messages];
    const systemIndex = messages.findIndex((m) => m.role === "system");
    if (systemIndex >= 0) {
        messages[systemIndex] = { ...messages[systemIndex], content: `${messages[systemIndex].content}\n\n${rule}` };
    } else {
        messages.unshift({ role: "system", content: rule });
    }
    return { ...body, messages };
}

async function viaOpenAiCompatible(
    base: string,
    apiKey: string,
    body: ChatBody,
    model: string | undefined,
    provider: string
): Promise<ChatResult> {
    const payload = {
        ...body,
        model: model || body.model,
        stream: false,
    };
    const response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data, provider };
}

async function viaGoogle(body: ChatBody, apiKey: string, model?: string): Promise<ChatResult> {
    const system = body.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
    const contents = body.messages
        .filter((m) => m.role !== "system")
        .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model || GOOGLE_DEFAULT_MODEL}:generateContent`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
                contents,
                systemInstruction: system ? { parts: [{ text: system }] } : undefined,
            }),
        }
    );
    const payload = (await response.json().catch(() => ({}))) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!response.ok || !text) {
        return { ok: false, status: response.status, data: payload, provider: "google" };
    }
    return {
        ok: true,
        status: 200,
        provider: "google",
        data: {
            id: `chatcmpl-${Date.now()}`,
            object: "chat.completion",
            model: model || GOOGLE_DEFAULT_MODEL,
            choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
            usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
        },
    };
}

function providerFromCookie(cookieHeader?: string | null): string | null {
    if (!cookieHeader) return null;
    const match = /(?:^|;\s*)nova-chat-provider=([^;]+)/.exec(cookieHeader);
    return match ? decodeURIComponent(match[1]) : null;
}

export async function chatCompletion(rawBody: string, env: ChatEnv, cookieHeader?: string | null): Promise<ChatResult> {
    let body: ChatBody;
    try {
        body = JSON.parse(rawBody) as ChatBody;
    } catch {
        return { ok: false, status: 400, data: { error: "bad-json" }, provider: "none" };
    }

    body = withLanguageRule(body);
    const chosen = body.provider && body.provider !== "auto" ? body.provider : providerFromCookie(cookieHeader);
    const only = chosen && chosen !== "auto" && chosen !== "" ? chosen : null;
    const attempts: Array<() => Promise<ChatResult>> = [];

    if (env.MALIBU_API_KEY && (!only || only === "malibu")) {
        const models = env.MALIBU_CHAT_MODEL ? [env.MALIBU_CHAT_MODEL] : [MALIBU_DEFAULT_MODEL, body.model].filter(Boolean) as string[];
        for (const model of models) {
            attempts.push(() => viaOpenAiCompatible(MALIBU_BASE, env.MALIBU_API_KEY as string, body, model, "malibu"));
        }
    }
    if (env.EROQ_API_KEY && (!only || only === "eroq")) {
        const models = env.EROQ_CHAT_MODEL
            ? [env.EROQ_CHAT_MODEL]
            : [...EROQ_DEFAULT_MODELS, body.model].filter(Boolean) as string[];
        for (const model of models) {
            attempts.push(() => viaOpenAiCompatible(EROQ_BASE, env.EROQ_API_KEY as string, body, model, "eroq"));
        }
    }
    if (env.OPENROUTER_API_KEY) {
        attempts.push(() =>
            viaOpenAiCompatible("https://openrouter.ai/api/v1", env.OPENROUTER_API_KEY as string, body, body.model, "openrouter")
        );
    }
    if (env.GOOGLE_AI_API_KEY && (!only || only === "google")) {
        attempts.push(() => viaGoogle(body, env.GOOGLE_AI_API_KEY as string, env.GOOGLE_CHAT_MODEL));
    }

    let last: ChatResult = { ok: false, status: 503, data: { error: "no-chat-provider" }, provider: "none" };
    for (const attempt of attempts) {
        try {
            let result = await attempt();
            // A provider can be briefly busy (429); one short retry is cheaper than
            // dropping to the next vendor for a single hiccup.
            if (!result.ok && result.status === 429) {
                await new Promise((resolve) => setTimeout(resolve, 2000));
                result = await attempt();
            }
            if (result.ok) return result;
            last = result;
        } catch (error) {
            last = {
                ok: false,
                status: 502,
                data: { error: error instanceof Error ? error.message : String(error) },
                provider: last.provider,
            };
        }
    }
    return last;
}
