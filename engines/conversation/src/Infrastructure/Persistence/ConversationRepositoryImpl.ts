import type { IStorageEngine } from "@nova-x-ai/storage";
import type { IConversationRepository } from "../../Domain/Repositories/IConversationRepository";
import { ConversationAggregate } from "../../Domain/Aggregates/ConversationAggregate";
import { ConversationId } from "../../Domain/ValueObjects/ConversationId";
import { SessionId } from "../../Domain/ValueObjects/SessionId";
import { TokenBudget } from "../../Domain/ValueObjects/TokenBudget";
import { CompressionStrategy } from "../../Domain/ValueObjects/CompressionStrategy";

interface StoredConversation {
    id: string;
    data: string;
}

export class ConversationRepositoryImpl implements IConversationRepository {
    private readonly storageRepository: {
        getById(key: string): Promise<StoredConversation | null>;
        save(entity: StoredConversation): Promise<void>;
        delete(key: string): Promise<void>;
        exists(key: string): Promise<boolean>;
        getAll(): Promise<StoredConversation[]>;
    };

    constructor(storageEngine: IStorageEngine) {
        const repo = storageEngine.getRepository<StoredConversation>("conversations");
        this.storageRepository = {
            getById: (key) => repo.getById(key),
            save: (entity) => repo.save(entity),
            delete: (key) => repo.delete(key),
            exists: (key) => repo.exists(key),
            getAll: () => repo.getAll()
        };
    }

    async save(conversation: ConversationAggregate): Promise<void> {
        const snapshot = conversation.getSnapshot() as Record<string, unknown>;
        const entity: StoredConversation = {
            id: snapshot.conversationId as string,
            data: JSON.stringify(snapshot)
        };
        await this.storageRepository.save(entity);
    }

    async getById(id: string): Promise<ConversationAggregate | null> {
        const entity = await this.storageRepository.getById(id);
        if (!entity) return null;
        const snapshot = JSON.parse(entity.data);
        const aggregate = new ConversationAggregate(
            ConversationId.create(snapshot.conversationId),
            SessionId.create(snapshot.sessionId),
            TokenBudget.default(),
            CompressionStrategy.fromString(snapshot.compressionStrategy || "none"),
            snapshot.maxRetries || 3
        );
        aggregate.restoreFromSnapshot(snapshot);
        return aggregate;
    }

    async getAll(): Promise<ConversationAggregate[]> {
        const entities = await this.storageRepository.getAll();
        const aggregates: ConversationAggregate[] = [];
        for (const entity of entities) {
            const snapshot = JSON.parse(entity.data);
            const aggregate = new ConversationAggregate(
                ConversationId.create(snapshot.conversationId),
                SessionId.create(snapshot.sessionId),
                TokenBudget.default(),
                CompressionStrategy.fromString(snapshot.compressionStrategy || "none"),
                snapshot.maxRetries || 3
            );
            aggregate.restoreFromSnapshot(snapshot);
            aggregates.push(aggregate);
        }
        return aggregates;
    }

    async delete(id: string): Promise<void> {
        await this.storageRepository.delete(id);
    }

    async exists(id: string): Promise<boolean> {
        return this.storageRepository.exists(id);
    }
}
