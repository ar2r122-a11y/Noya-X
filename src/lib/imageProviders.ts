/**
 * Image providers shared by the Worker route and the local dev/preview route.
 *
 * Kept free of any runtime-specific imports so the same code runs in the
 * Cloudflare Worker (src/worker.ts) and in Vite's middleware (vite.config.ts).
 * Credentials come from the environment only; nothing here reads a literal key.
 */

export interface ImageEnv {
    CLOUDFLARE_ACCOUNT_ID?: string;
    CLOUDFLARE_API_TOKEN?: string;
    EROQ_API_KEY?: string;
    EROQ_IMAGE_MODEL?: string;
    GOOGLE_AI_API_KEY?: string;
}

export interface ImageRequest {
    provider?: string;
    prompt: string;
    referenceImage?: string;
    negativePrompt?: string;
    width?: number;
    height?: number;
    seed?: number | null;
    count?: number;
}

export interface GeneratedImage {
    dataUri: string;
    width: number;
    height: number;
    provider: string;
}

export interface ImageResponse {
    images: GeneratedImage[];
    provider: string;
    error?: string;
}

const CLOUDFLARE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const GOOGLE_MODELS = ["gemini-2.5-flash-image", "gemini-2.5-flash-image-preview"];
const POLLINATIONS_MODEL = "flux";

export function providerStatus(env: ImageEnv): Record<string, boolean> {
    return {
        cloudflare: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN),
        eroq: Boolean(env.EROQ_API_KEY),
        google: Boolean(env.GOOGLE_AI_API_KEY),
        pollinations: true,
    };
}

function toBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

async function viaCloudflare(request: ImageRequest, env: ImageEnv): Promise<GeneratedImage[]> {
    if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_API_TOKEN) throw new Error("cloudflare-not-configured");
    const url = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${CLOUDFLARE_MODEL}`;
    const response = await fetch(url, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
            "Content-Type": "application/json",
        },
        // flux-1-schnell rejects size hints it did not train on; ask for the
        // prompt only and let the client crop the result to the portrait ratio.
        body: JSON.stringify({
            prompt: request.prompt,
            steps: 4,
        }),
    });

    if (!response.ok) throw new Error(`cloudflare-${response.status}`);
    const payload = (await response.json()) as { result?: { image?: string }; errors?: unknown };
    const base64 = payload.result?.image;
    if (!base64) throw new Error("cloudflare-empty");

    return [
        {
            dataUri: `data:image/png;base64,${base64}`,
            width: request.width ?? 768,
            height: request.height ?? 1024,
            provider: "cloudflare",
        },
    ];
}

async function viaEroq(request: ImageRequest, env: ImageEnv): Promise<GeneratedImage[]> {
    if (!env.EROQ_API_KEY) throw new Error("eroq-not-configured");
    const model = env.EROQ_IMAGE_MODEL || "eroq-flash-image";
    const prompt = request.negativePrompt
        ? `${request.prompt}. Avoid: ${request.negativePrompt}`
        : request.prompt;

    const response = await fetch("https://eroq.ai/v1/images/generations", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${env.EROQ_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, prompt, n: 1, size: "1024x1024", response_format: "b64_json" }),
    });
    if (!response.ok) throw new Error(`eroq-${response.status}`);
    const payload = (await response.json()) as {
        data?: Array<{ b64_json?: string; url?: string }>;
    };
    const item = payload.data?.[0];
    if (!item) throw new Error("eroq-empty");
    if (item.b64_json) {
        return [
            {
                dataUri: `data:image/png;base64,${item.b64_json}`,
                width: request.width ?? 768,
                height: request.height ?? 1024,
                provider: "eroq",
            },
        ];
    }
    if (item.url) {
        const image = await fetch(item.url);
        const buffer = await image.arrayBuffer();
        const contentType = image.headers.get("content-type") ?? "image/png";
        return [
            {
                dataUri: `data:${contentType};base64,${toBase64(buffer)}`,
                width: request.width ?? 768,
                height: request.height ?? 1024,
                provider: "eroq",
            },
        ];
    }
    throw new Error("eroq-empty");
}

async function viaGoogle(request: ImageRequest, env: ImageEnv): Promise<GeneratedImage[]> {
    if (!env.GOOGLE_AI_API_KEY) throw new Error("google-not-configured");
    const base = request.negativePrompt
        ? `${request.prompt}\n\nAvoid: ${request.negativePrompt}`
        : request.prompt;
    const text = request.referenceImage
        ? `Edit this reference photograph. Keep the same person exactly: same face, same hair, same eyes, same features, same age. Change only the pose and expression. Keep the deep violet lighting. Do not change the identity. ${base}`
        : base;

    const referencePart = request.referenceImage
        ? (() => {
              const match = /^data:(image\/[a-z+]+);base64,(.*)$/i.exec(request.referenceImage);
              return match ? { inlineData: { mimeType: match[1], data: match[2] } } : null;
          })()
        : null;

    let lastError = "google-failed";
    for (const model of GOOGLE_MODELS) {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": env.GOOGLE_AI_API_KEY,
                },
                body: JSON.stringify({
                    contents: [{ parts: referencePart ? [referencePart, { text }] : [{ text }] }],
                }),
            }
        );
        if (!response.ok) {
            lastError = `google-${response.status}`;
            continue;
        }
        const payload = (await response.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }>;
        };
        const parts = payload.candidates?.[0]?.content?.parts ?? [];
        const inline = parts.find((part) => part.inlineData?.data)?.inlineData;
        if (!inline?.data) {
            lastError = "google-empty";
            continue;
        }
        return [
            {
                dataUri: `data:${inline.mimeType ?? "image/png"};base64,${inline.data}`,
                width: request.width ?? 768,
                height: request.height ?? 1024,
                provider: "google",
            },
        ];
    }
    throw new Error(lastError);
}

async function viaPollinations(request: ImageRequest): Promise<GeneratedImage[]> {
    const width = request.width ?? 768;
    const height = request.height ?? 1024;
    const seed = request.seed ?? Math.floor(Math.random() * 1_000_000);
    const prompt = request.negativePrompt
        ? `${request.prompt} --no ${request.negativePrompt}`
        : request.prompt;
    const url =
        `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
        `?width=${width}&height=${height}&seed=${seed}&model=${POLLINATIONS_MODEL}&nologo=true`;

    // The free endpoint throttles per IP and returns 5xx while it queues, so try a
    // few times with a short backoff before giving up on it.
    let lastError = "pollinations-failed";
    for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
        try {
            const response = await fetch(url);
            if (!response.ok) {
                lastError = `pollinations-${response.status}`;
                continue;
            }
            const buffer = await response.arrayBuffer();
            if (!buffer.byteLength) {
                lastError = "pollinations-empty";
                continue;
            }
            const contentType = response.headers.get("content-type") ?? "image/jpeg";
            return [{ dataUri: `data:${contentType};base64,${toBase64(buffer)}`, width, height, provider: "pollinations" }];
        } catch (error) {
            lastError = error instanceof Error ? error.message : String(error);
        }
    }
    throw new Error(lastError);
}

export async function generateImages(request: ImageRequest, env: ImageEnv): Promise<ImageResponse> {
    const status = providerStatus(env);
    const requested = request.provider ?? "cloudflare";
    const order: string[] =
        requested === "auto"
            ? (["cloudflare", "eroq", "google", "pollinations"] as string[])
            : [requested, ...(["cloudflare", "eroq", "google", "pollinations"] as string[]).filter((p) => p !== requested)];

    let lastError = "no-provider";
    for (const provider of order) {
        if (!status[provider]) continue;
        try {
            const images =
                provider === "cloudflare"
                    ? await viaCloudflare(request, env)
                    : provider === "eroq"
                      ? await viaEroq(request, env)
                      : provider === "google"
                        ? await viaGoogle(request, env)
                        : await viaPollinations(request);
            if (images.length) return { images, provider };
        } catch (error) {
            lastError = error instanceof Error ? error.message : String(error);
        }
    }
    return { images: [], provider: requested, error: lastError };
}
