import type { IEventBus } from "@nova-x-ai/core";
import { ImageEngineImpl, FakeImageProviderAdapter, RemoteImageProviderAdapter, GetImageQuery, ListImagesQuery, ImageDetailDto, ImageSummaryDto } from "@nova-x-ai/image";
import { ImagePromptOrchestrator } from "@nova-x-ai/image/Domain/Services/ImageEngineServices";
import { getSharedStorageEngine } from "./SharedInfrastructure";
import { ImageRepositoryAdapter, RenderJobRepositoryAdapter, ImageAssetRepositoryAdapter, ImageCandidateRepositoryAdapter } from "./ImageRepositoryAdapters";

export class ImageEngineClient {
    private static instance: ImageEngineImpl | null = null;
    private static initPromise: Promise<ImageEngineImpl> | null = null;

    static async getEngine(): Promise<ImageEngineImpl> {
        if (ImageEngineClient.instance) {
            return ImageEngineClient.instance;
        }
        if (ImageEngineClient.initPromise) {
            return ImageEngineClient.initPromise;
        }

        ImageEngineClient.initPromise = ImageEngineClient.createEngine();
        ImageEngineClient.instance = await ImageEngineClient.initPromise;
        return ImageEngineClient.instance;
    }

    static async getImage(imageId: string, requesterId?: string): Promise<ImageDetailDto> {
        const engine = await ImageEngineClient.getEngine();
        return engine.getImage(new GetImageQuery(imageId, requesterId));
    }

    static async listImages(options?: {
        sessionId?: string;
        ownerId?: string;
        status?: string;
        mode?: string;
        limit?: number;
        offset?: number;
    }): Promise<ImageSummaryDto[]> {
        const engine = await ImageEngineClient.getEngine();
        const opts = options ?? {};
        return engine.listImages(new ListImagesQuery(
            opts.sessionId,
            opts.ownerId,
            opts.status,
            opts.mode,
            opts.limit ?? 50,
            opts.offset ?? 0
        ));
    }

    static async createEngine(): Promise<ImageEngineImpl> {
        const storageEngine = getSharedStorageEngine();
        const eventBus = storageEngine.eventBus as IEventBus;

        const imageRepo = storageEngine.getRepository<any>("images");
        const renderJobRepo = storageEngine.getRepository<any>("render_jobs");
        const assetRepo = storageEngine.getRepository<any>("image_assets");
        const candidateRepo = storageEngine.getRepository<any>("image_candidates");

        const providerOrchestrator = new (await import("@nova-x-ai/image")).MultiProviderImageOrchestrator();
        const fakeProvider = new FakeImageProviderAdapter();
        fakeProvider.setLatencyMs(50);
        providerOrchestrator.registerProvider("fake", fakeProvider, 1);

        // Remote providers run behind /api/ai/image, which owns the credentials and
        // falls back to the free endpoint. The engine only sees adapters, so another
        // vendor is a route change rather than a Nova Core change.
        providerOrchestrator.registerProvider("cloudflare", new RemoteImageProviderAdapter({ providerId: "cloudflare" }), 30);
        providerOrchestrator.registerProvider("eroq", new RemoteImageProviderAdapter({ providerId: "eroq" }), 25);
        providerOrchestrator.registerProvider("google", new RemoteImageProviderAdapter({ providerId: "google" }), 20);
        providerOrchestrator.registerProvider("pollinations", new RemoteImageProviderAdapter({ providerId: "pollinations" }), 10);

        const promptOrchestrator = new ImagePromptOrchestrator();

        const engine = new ImageEngineImpl(
            eventBus,
            new ImageRepositoryAdapter(imageRepo),
            new RenderJobRepositoryAdapter(renderJobRepo),
            new ImageAssetRepositoryAdapter(assetRepo),
            new ImageCandidateRepositoryAdapter(candidateRepo),
            providerOrchestrator,
            promptOrchestrator
        );

        return engine;
    }

    static async reset(): Promise<void> {
        if (ImageEngineClient.instance) {
            await ImageEngineClient.instance.shutdown();
            ImageEngineClient.instance = null;
            ImageEngineClient.initPromise = null;
        }
        localStorage.removeItem("nova-storage");
    }
}
