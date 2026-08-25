import type { IEventBus } from "@nova-x-ai/core";
import { WorldEngine } from "@nova-x-ai/world";
import { WorldRepositoryImpl } from "@nova-x-ai/world";
import { WorldClockRepositoryImpl } from "@nova-x-ai/world";
import { RegionRegistryRepositoryImpl } from "@nova-x-ai/world";
import { WorldEventStoreRepositoryImpl } from "@nova-x-ai/world";
import { getSharedStorageEngine } from "./SharedInfrastructure";

export class WorldEngineClient {
    private static instance: WorldEngine | null = null;
    private static initPromise: Promise<WorldEngine | null> | null = null;

    static async getEngine(): Promise<WorldEngine | null> {
        if (WorldEngineClient.instance) {
            return WorldEngineClient.instance;
        }
        if (WorldEngineClient.initPromise) {
            return WorldEngineClient.initPromise;
        }

        WorldEngineClient.initPromise = WorldEngineClient.createEngine();
        try {
            WorldEngineClient.instance = await WorldEngineClient.initPromise;
            return WorldEngineClient.instance;
        } catch {
            WorldEngineClient.instance = null;
            WorldEngineClient.initPromise = null;
            return null;
        }
    }

    private static async createEngine(): Promise<WorldEngine | null> {
        try {
            const storageEngine = getSharedStorageEngine();
            const eventBus = storageEngine.eventBus as IEventBus;

            const worldRepository = new WorldRepositoryImpl(storageEngine);
            const clockRepository = new WorldClockRepositoryImpl(storageEngine);
            const regionRegistryRepository = new RegionRegistryRepositoryImpl(storageEngine);
            const eventStoreRepository = new WorldEventStoreRepositoryImpl(storageEngine);

            const engine = new WorldEngine(
                eventBus,
                worldRepository,
                clockRepository,
                regionRegistryRepository,
                eventStoreRepository,
                {} as any,
                {} as any,
                {} as any,
                {} as any
            );

            return engine;
        } catch {
            return null;
        }
    }

    static async reset(): Promise<void> {
        WorldEngineClient.instance = null;
        WorldEngineClient.initPromise = null;
    }
}
