import type {
    IImageProviderAdapter,
    GenerationResult,
    GenerationStreamChunk,
    ImageGenerationRequest,
} from "../../Contracts/IImageProviderAdapter";

/**
 * Image provider that lives behind our own `/api/ai/image` route.
 *
 * The route owns the upstream credentials (Cloudflare Workers AI, Google
 * Gemini image) and falls back to the free Pollinations endpoint, so the
 * browser never holds a key and the engine does not care which vendor ran.
 * Adding a vendor means adding it to the route, not touching Nova Core.
 */

export type RemoteImageProviderId = "cloudflare" | "eroq" | "google" | "pollinations" | "auto";

export interface RemoteImageProviderOptions {
    providerId?: RemoteImageProviderId;
    endpoint?: string;
    timeoutMs?: number;
    /** Data URI of the portrait to keep the same face, when the provider accepts one. */
    referenceImage?: string;
}

interface RouteImage {
    dataUri: string;
    width: number;
    height: number;
    provider: string;
}

export class RemoteImageProviderAdapter implements IImageProviderAdapter {
    private readonly providerId: RemoteImageProviderId;
    private readonly endpoint: string;
    private readonly timeoutMs: number;
    private readonly referenceImage?: string;
    private lastLatency = 0;
    private lastChecked = 0;
    private available: boolean | null = null;

    constructor(options: RemoteImageProviderOptions = {}) {
        this.providerId = options.providerId ?? "cloudflare";
        this.endpoint = options.endpoint ?? "/api/ai/image";
        this.timeoutMs = options.timeoutMs ?? 90_000;
        this.referenceImage = options.referenceImage;
    }

    async executeGeneration(request: ImageGenerationRequest): Promise<GenerationResult> {
        const started = Date.now();
        const body = {
            provider: this.providerId,
            prompt: request.prompt,
            negativePrompt: request.negativePrompt,
            width: request.width || 768,
            height: request.height || 1024,
            seed: request.seed ?? null,
            count: Math.min(request.candidateCount || 1, 4),
            referenceImage: this.referenceImage,
        };

        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), this.timeoutMs);
            const response = await fetch(this.endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
                signal: controller.signal,
            });
            clearTimeout(timer);

            const payload = (await response.json().catch(() => ({}))) as {
                images?: RouteImage[];
                error?: string;
                provider?: string;
            };

            this.lastLatency = Date.now() - started;
            this.lastChecked = Date.now();

            if (!response.ok || !payload.images?.length) {
                this.available = false;
                return {
                    success: false,
                    candidates: [],
                    providerId: payload.provider ?? this.providerId,
                    latencyMs: this.lastLatency,
                };
            }

            this.available = true;
            return {
                success: true,
                candidates: payload.images.map((image, index) => ({
                    uri: image.dataUri,
                    width: image.width,
                    height: image.height,
                    seed: request.seed ?? Date.now() + index,
                    score: 1 - index * 0.05,
                })),
                providerId: payload.provider ?? this.providerId,
                latencyMs: this.lastLatency,
            };
        } catch {
            this.lastLatency = Date.now() - started;
            this.lastChecked = Date.now();
            this.available = false;
            return { success: false, candidates: [], providerId: this.providerId, latencyMs: this.lastLatency };
        }
    }

    async executeStream(request: ImageGenerationRequest): Promise<AsyncIterable<GenerationStreamChunk>> {
        const result = await this.executeGeneration(request);
        const chunks: GenerationStreamChunk[] = result.candidates.map((candidate, index) => ({
            providerId: result.providerId,
            chunkIndex: index,
            totalChunks: result.candidates.length,
            dataUri: candidate.uri,
            isFinal: index === result.candidates.length - 1,
            metadata: {},
        }));
        return (async function* () {
            for (const chunk of chunks) yield chunk;
        })();
    }

    async isAvailable(): Promise<boolean> {
        if (this.available !== null && Date.now() - this.lastChecked < 60_000) {
            return this.available;
        }
        try {
            const response = await fetch(this.endpoint, { method: "GET" });
            const payload = (await response.json()) as { providers?: Record<string, boolean> };
            this.lastChecked = Date.now();
            this.available =
                response.ok &&
                (this.providerId === "auto"
                    ? Boolean(payload.providers && Object.values(payload.providers).some(Boolean))
                    : Boolean(payload.providers?.[this.providerId]));
            return this.available;
        } catch {
            this.lastChecked = Date.now();
            this.available = false;
            return false;
        }
    }

    async getHealth(): Promise<{ status: string; latencyMs: number; lastChecked: number }> {
        const ok = await this.isAvailable();
        return {
            status: ok ? "healthy" : "unavailable",
            latencyMs: this.lastLatency,
            lastChecked: this.lastChecked || Date.now(),
        };
    }

    async getCapabilities(): Promise<{
        supportedModes: string[];
        maxResolution: { width: number; height: number };
        supportsStreaming: boolean;
        rateLimitRemaining: number;
    }> {
        return {
            supportedModes: ["text-to-image"],
            maxResolution: { width: 1024, height: 1024 },
            supportsStreaming: false,
            rateLimitRemaining: -1,
        };
    }
}
