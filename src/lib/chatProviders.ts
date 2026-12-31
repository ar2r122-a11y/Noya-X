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
    /** Translation and other machine tasks: the reply language is fixed by the prompt. */
    noLanguageRule?: boolean;
}

export interface ChatResult {
    ok: boolean;
    status: number;
    data: unknown;
    provider: string;
}

const MALIBU_BASE = "https://api.malibu.tech/v1";
/** One vendor may not hold the reply longer than this. */
const PROVIDER_TIMEOUT_MS = 25_000;
/** How long a vendor gets alone before the next one starts in parallel. */
const HEDGE_DELAY_MS = 2_500;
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
            ? [
                  "LANGUAGE RULE, which overrides every earlier instruction including the character sheet:",
                  "The user's most recent message is written in Arabic.",
                  "Answer in Arabic only, in the same register the user used.",
                  "If your earlier replies in this conversation were in another language, ignore that and switch now.",
                  "Never answer in English unless the user's latest message is in English.",
                  "Any action, gesture or tone you perform must be wrapped in *asterisks* and never written as plain text.",
              ].join(" ")
            : [
                  "LANGUAGE RULE, which overrides every earlier instruction including the character sheet:",
                  "The user's most recent message is written in English.",
                  "Answer in English only, in the same register the user used.",
                  "If your earlier replies in this conversation were in another language, ignore that and switch now.",
                  "Never answer in another language unless the user's latest message is in it.",
                  "Any action, gesture or tone you perform must be wrapped in *asterisks* and never written as plain text.",
              ].join(" ");

    // Appended last on purpose: the instruction closest to the reply wins, and the
    // character sheet often hard-codes a language of its own.
    const messages = [...body.messages, { role: "system" as const, content: rule }];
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
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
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
            signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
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

    if (!body.noLanguageRule) body = withLanguageRule(body);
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

    // The first vendor to answer wins. Waiting for a slow vendor before trying the
    // next one is what made replies feel stuck, so the next attempt starts on a
    // hedge timer while the current one is still running.
    return new Promise<ChatResult>((resolve) => {
        let next = 0;
        let running = 0;
        let settled = false;
        let last: ChatResult = { ok: false, status: 503, data: { error: "no-chat-provider" }, provider: "none" };

        const finish = (result: ChatResult) => {
            if (settled) return;
            settled = true;
            clearInterval(hedge);
            resolve(result);
        };

        const launch = () => {
            if (settled || next >= attempts.length) return;
            const attempt = attempts[next++];
            running += 1;
            attempt()
                .then((result) => {
                    running -= 1;
                    if (settled) return;
                    if (result.ok) {
                        finish(result);
                        return;
                    }
                    last = result;
                    if (running === 0) launch();
                })
                .catch((error: unknown) => {
                    running -= 1;
                    last = {
                        ok: false,
                        status: 502,
                        data: { error: error instanceof Error ? error.message : String(error) },
                        provider: last.provider,
                    };
                    if (running === 0 && !settled) launch();
                });
        };

        const hedge = setInterval(() => {
            if (settled) return;
            if (next < attempts.length) launch();
            else if (running === 0) finish(last);
        }, HEDGE_DELAY_MS);

        if (attempts.length === 0) {
            finish(last);
            return;
        }
        launch();
    });
}
