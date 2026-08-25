import { describe, it, expect } from "vitest";
import { CharacterRepositoryImpl } from "../../src/Infrastructure/Persistence/CharacterRepositoryImpl";
import { CharacterAggregateFactory } from "../../src/Domain/Services/CharacterAggregateFactory";
import { CharacterContextBuilder } from "../../src/Domain/Services/CharacterContextBuilder";
import type { IStorageEngine, IRepository } from "@nova-x-ai/storage";

class JsonStorageEngine implements IStorageEngine {
    readonly eventBus: any = { publish: async () => {}, subscribe: () => {} };
    private repos = new Map<string, Map<string, any>>();
    getRepository<T>(collection: string): IRepository<T> {
        let m = this.repos.get(collection);
        if (!m) {
            m = new Map();
            this.repos.set(collection, m);
        }
        const map = m;
        return {
            getById: async (key: string) => map.get(key) ?? null,
            getAll: async () => Array.from(map.values()),
            save: async (entity: T) => { map.set((entity as any).id, entity); },
            delete: async (key: string) => { map.delete(key); },
            exists: async (key: string) => map.has(key),
        };
    }
    getUnitOfWork() { return { getRepository: <T>(c: string) => this.getRepository<T>(c), commit: async () => {}, rollback: async () => {}, isActive: () => false, transactionId: "t" }; }
    getEventStore() { return { appendToStream: async () => {}, readStream: async () => [], readAllStreams: async () => [], getStreamVersion: async () => 0, subscribeToStream: () => () => {} } as any; }
    getSnapshotStore() { return { saveSnapshot: async () => {}, getSnapshot: async () => null, deleteSnapshot: async () => {}, getAllSnapshots: async () => [], compact: async () => 0 } as any; }
    getProjectionStore() { return { saveProjection: async () => {}, getProjection: async () => null, deleteProjection: async () => {}, listProjections: async () => [], resetProjection: async () => {} } as any; }
    getWAL() { return { append: async () => {}, readEntries: async () => [], truncate: async () => {}, clear: async () => {}, getCount: async () => 0 } as any; }
    getDeltaLog() { return { recordDelta: async () => {}, getDeltas: async () => [], resolveConflicts: async () => null, clear: async () => {}, getAllStreams: async () => [] } as any; }
    getBackupStore() { return { createBackup: async () => {}, getBackup: async () => null, listBackups: async () => [], deleteBackup: async () => {}, restoreBackup: async () => {} } as any; }
    getQuotaPolicy() { return { checkQuota: () => ({ allowed: true }), calculateUsage: (_a: any, _b: any) => _a, getEvictionCandidates: async () => [] } as any; }
    getCompressionEngine() { return { compress: async (d: any) => ({ data: d, algorithm: "none" }), decompress: async (d: any) => d, estimateCompressionRatio: async () => 1 } as any; }
    getDeduplicationEngine() { return { computeFingerprint: async () => "", isDuplicate: async () => false, recordFingerprint: async () => {}, prune: async () => 0 } as any; }
    getEncryptionBoundary() { return { encrypt: async (d: any) => ({ data: d, keyId: "none" }), decrypt: async (d: any) => d, rotateKey: async () => {} } as any; }
    getCacheProvider() { return { get: async () => null, set: async () => {}, delete: async () => {}, clear: async () => {}, getKeys: async () => [] } as any; }
    getMigrationRunner() { return { getPendingMigrations: async () => [], getAppliedMigrations: async () => [], applyMigration: async () => {}, rollbackMigration: async () => {}, getCurrentSchemaVersion: async () => "1.0.0" } as any; }
    async getQuotaUsage() { return { totalBytes: 0, eventStoreBytes: 0, snapshotBytes: 0, backupBytes: 0, limitBytes: 0, lastUpdated: 0 } as any; }
    async interrupt() {}
    async recover() {}
}

function makeAggregate(name: string) {
    return CharacterAggregateFactory.createFromTemplate({
        name,
        title: "Hero",
        origin: "Earth",
        age: "25",
        biography: "A brave test character",
        tagline: "Go!",
        occupation: "Tester",
        publicNotes: "",
        visualDescription: "tall",
        avatarUri: "data:image/png;base64,abc",
        clothingStyle: "casual",
        distinguishingMarks: "",
        tone: "neutral",
        pitch: 1.0,
        speechTempo: "normal",
        vocabularyLevel: 0.5,
        dialectNotes: [],
        knownFacts: [],
        expertiseAreas: [],
        blindSpots: [],
        activeGoals: [],
        motivations: [],
        schedule: [],
        fallbackBehavior: "idle",
        skillMatrix: [],
        inventoryItems: [],
        affinityMap: [],
        currentEmotion: "neutral",
        arousalLevel: 0.5,
        interactionCount: 0,
        evolutionStage: "initial",
        allowedActions: [],
        toolAccess: "user",
        privateBoundaries: [],
        accessControlList: [],
        currentLocation: "unknown",
        characterStatus: "active",
        energyLevel: 1.0,
        moralAlignment: "neutral",
        quirks: [],
        fears: [],
        desires: [],
        traits: [{ name: "openness", score: 0.8 }],
    } as any);
}

describe("Character identity round-trip (regression for context loss)", () => {
    it("preserves id across JSON persistence so the Chat/Conversation pipeline resolves the character", async () => {
        const repo = new CharacterRepositoryImpl(new JsonStorageEngine());

        const original = makeAggregate("Test Hero");
        const storedId = original.getId().getValue();
        await repo.save(original);

        // Home page flow: active characters are reconstructed via getAll()
        const active = await repo.getActiveCharacters();
        const listed = active.find((c) => c.getName() === "Test Hero");
        expect(listed).toBeDefined();
        const listedId = listed!.getId().getValue();
        // The displayed id MUST equal the storage id (regression: was regenerated)
        expect(listedId).toBe(storedId);

        // Chat/Conversation flow: buildContext(requesterId = listedId) resolves the aggregate
        const resolved = await repo.findById(listedId);
        expect(resolved).not.toBeNull();
        expect(resolved!.getId().getValue()).toBe(storedId);

        // CharacterContextBuilder produces a real character prompt context (not the generic fallback)
        const ctx = new CharacterContextBuilder().buildPromptContext(resolved!);
        expect(ctx.contextBlock).toContain("Name: Test Hero");
        expect(ctx.contextBlock).toContain("Traits");
    });
});
