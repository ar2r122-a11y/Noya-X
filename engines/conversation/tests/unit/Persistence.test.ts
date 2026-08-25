import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IEventBus } from "@nova-x-ai/core";
import { AIRouter, FakeAiProvider } from "@nova-x-ai/ai-router";
import { ConversationEngine } from "../../src/Presentation/ConversationEngine";
import { IConversationContextBuilder } from "../../src/Domain/Services/ConversationContextBuilder";

const mockLocalStorage = (() => {
    const store: Record<string, string> = {};
    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => { store[key] = value; },
        removeItem: (key: string) => { delete store[key]; },
        clear: () => { Object.keys(store).forEach(k => delete store[k]); },
        store
    };
})();

function createMockStorageEngine(): any {
    const collections = new Map<string, Map<string, any>>();

    const getRepo = (collection: string) => {
        let col = collections.get(collection);
        if (!col) {
            col = new Map<string, any>();
            collections.set(collection, col);
        }
        return {
            async getById(key: string) { return col!.get(key) || null; },
            async getAll() { return Array.from(col!.values()); },
            async save(entity: any) {
                const id = entity.id || entity.sessionId || entity.conversationId;
                if (id) col!.set(id, entity);
            },
            async delete(key: string) { col!.delete(key); },
            async exists(key: string) { return col!.has(key); }
        };
    };

    return {
        eventBus: { publish: async () => {}, subscribe: () => {} } as unknown as IEventBus,
        getRepository: <T>(collection: string) => getRepo(collection),
        getUnitOfWork: () => ({
            getRepository: <T>(collection: string) => getRepo(collection),
            commit: async () => {},
            rollback: async () => {},
            isActive: () => false,
            transactionId: "test-uow"
        }),
        getEventStore: () => ({
            appendToStream: async () => {},
            readStream: async () => [],
            readAllStreams: async () => [],
            getStreamVersion: async () => 0,
            subscribeToStream: () => () => {}
        }),
        getSnapshotStore: () => ({
            saveSnapshot: async () => {},
            getSnapshot: async () => null,
            deleteSnapshot: async () => {},
            getAllSnapshots: async () => [],
            compact: async () => 0
        }),
        getProjectionStore: () => ({
            saveProjection: async () => {},
            getProjection: async () => null,
            deleteProjection: async () => {},
            listProjections: async () => [],
            resetProjection: async () => {}
        }),
        getWAL: () => ({
            append: async () => {},
            readEntries: async () => [],
            truncate: async () => {},
            clear: async () => {},
            getCount: async () => 0
        }),
        getDeltaLog: () => ({
            recordDelta: async () => {},
            getDeltas: async () => [],
            resolveConflicts: async () => null,
            clear: async () => {},
            getAllStreams: async () => []
        }),
        getBackupStore: () => ({
            createBackup: async () => {},
            getBackup: async () => null,
            listBackups: async () => [],
            deleteBackup: async () => {},
            restoreBackup: async () => {}
        }),
        getQuotaPolicy: () => ({
            checkQuota: () => ({ allowed: true }),
            calculateUsage: (_c: any, a: any) => a,
            getEvictionCandidates: async () => []
        }),
        getCompressionEngine: () => ({
            compress: async (d: ArrayBuffer) => ({ data: d, algorithm: "none" }),
            decompress: async (d: ArrayBuffer) => d,
            estimateCompressionRatio: async () => 1
        }),
        getDeduplicationEngine: () => ({
            computeFingerprint: async () => "",
            isDuplicate: async () => false,
            recordFingerprint: async () => {},
            prune: async () => 0
        }),
        getEncryptionBoundary: () => ({
            encrypt: async (d: ArrayBuffer) => ({ data: d, keyId: "none" }),
            decrypt: async (d: ArrayBuffer) => d,
            rotateKey: async () => {}
        }),
        getCacheProvider: () => ({
            get: async () => null,
            set: async () => {},
            delete: async () => {},
            clear: async () => {},
            getKeys: async () => []
        }),
        getMigrationRunner: () => ({
            getPendingMigrations: async () => [],
            getAppliedMigrations: async () => [],
            applyMigration: async () => {},
            rollbackMigration: async () => {},
            getCurrentSchemaVersion: async () => "1.0.0"
        }),
        async getQuotaUsage() {
            return {
                totalBytes: 1024 * 1024 * 1024,
                eventStoreBytes: 0,
                snapshotBytes: 0,
                backupBytes: 0,
                limitBytes: 1024 * 1024 * 1024,
                lastUpdated: Date.now()
            };
        },
        async interrupt() {},
        async recover() {}
    };
}

function createEngine(storageEngine: any) {
    const eventBus = {
        publish: async () => {},
        subscribe: () => {}
    } as unknown as IEventBus;

    const router = new AIRouter();
    router.registerProvider(new FakeAiProvider(), 1, true);

    const contextBuilder = {
        buildContext: async () => ({
            memoryContext: "Memory: test",
            emotionContext: "Emotion: happy",
            relationshipContext: "Relationship: friend",
            worldContext: "World: earth",
            storyContext: "Story: hero",
            characterContext: "Name: Test Character"
        })
    } as unknown as IConversationContextBuilder;

    return new ConversationEngine(eventBus, router, contextBuilder, storageEngine);
}

describe("Conversation Persistence", () => {
    beforeEach(() => {
        mockLocalStorage.clear();
        (global as any).localStorage = mockLocalStorage;
    });

    it("should persist conversation and messages across engine instances", async () => {
        const storageEngine = createMockStorageEngine();
        const engine1 = createEngine(storageEngine);
        const convId = "conv-persist-test";

        await engine1.startSession({
            conversationId: convId,
            ownerId: "char-1",
            participantIds: ["char-1"],
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        await engine1.postMessage({
            conversationId: convId,
            sessionId: "session-1",
            authorId: "char-1",
            content: "Hello, persist me!",
            role: "user",
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        const history1 = await engine1.getMessageHistory({
            conversationId: convId,
            requesterId: "char-1",
            limit: 50
        });
        expect(history1.length).toBe(1);
        expect(history1[0].content).toBe("Hello, persist me!");

        const engine2 = createEngine(storageEngine);
        const history2 = await engine2.getMessageHistory({
            conversationId: convId,
            requesterId: "char-1",
            limit: 50
        });
        expect(history2.length).toBe(1);
        expect(history2[0].content).toBe("Hello, persist me!");
    });

    it("should persist conversation state across engine instances", async () => {
        const storageEngine = createMockStorageEngine();
        const engine1 = createEngine(storageEngine);
        const convId = "conv-persist-state";

        await engine1.startSession({
            conversationId: convId,
            ownerId: "char-1",
            participantIds: ["char-1"],
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        const conv1 = await engine1.getConversation({ conversationId: convId, requesterId: "char-1" });
        expect(conv1?.messageCount).toBe(0);

        await engine1.postMessage({
            conversationId: convId,
            sessionId: "session-1",
            authorId: "char-1",
            content: "State test",
            role: "user",
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        const conv1After = await engine1.getConversation({ conversationId: convId, requesterId: "char-1" });
        expect(conv1After?.messageCount).toBe(1);

        const engine2 = createEngine(storageEngine);
        const conv2 = await engine2.getConversation({ conversationId: convId, requesterId: "char-1" });
        expect(conv2?.messageCount).toBe(1);
        expect(conv2?.state).toBe("waitingForAI");
    });

    it("should restore messages from snapshot", async () => {
        const engine = createEngine(createMockStorageEngine());
        const convId = "conv-snapshot-test";

        await engine.startSession({
            conversationId: convId,
            ownerId: "char-1",
            participantIds: ["char-1"],
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        await engine.postMessage({
            conversationId: convId,
            sessionId: "session-1",
            authorId: "char-1",
            content: "Snapshot message",
            role: "user",
            claims: { roles: ["user"], permissions: ["chat"] }
        });

        const snapshot = await engine.takeSnapshot(convId);
        expect((snapshot as any).messages.length).toBe(1);
        expect((snapshot as any).messages[0].content).toBe("Snapshot message");

        await engine.restoreFromSnapshot(convId, snapshot);

        const history = await engine.getMessageHistory({
            conversationId: convId,
            requesterId: "char-1",
            limit: 50
        });
        expect(history.length).toBe(1);
        expect(history[0].content).toBe("Snapshot message");
    });
});
