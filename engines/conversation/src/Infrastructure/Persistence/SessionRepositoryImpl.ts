import type { IStorageEngine } from "@nova-x-ai/storage";
import type { ISessionRepository } from "../../Domain/Repositories/ISessionRepository";

interface StoredSession {
    id: string;
    data: string;
}

export class SessionRepositoryImpl implements ISessionRepository {
    private readonly storageRepository: {
        getById(key: string): Promise<StoredSession | null>;
        save(entity: StoredSession): Promise<void>;
        delete(key: string): Promise<void>;
        exists(key: string): Promise<boolean>;
        getAll(): Promise<StoredSession[]>;
    };

    constructor(storageEngine: IStorageEngine) {
        const repo = storageEngine.getRepository<StoredSession>("sessions");
        this.storageRepository = {
            getById: (key) => repo.getById(key),
            save: (entity) => repo.save(entity),
            delete: (key) => repo.delete(key),
            exists: (key) => repo.exists(key),
            getAll: () => repo.getAll()
        };
    }

    async save(session: {
        sessionId: string;
        conversationId: string;
        state: string;
        createdAt: number;
        lastActivityAt: number;
        metadata: Record<string, unknown>;
    }): Promise<void> {
        const entity: StoredSession = {
            id: session.sessionId,
            data: JSON.stringify(session)
        };
        await this.storageRepository.save(entity);
    }

    async getById(sessionId: string): Promise<{
        sessionId: string;
        conversationId: string;
        state: string;
        createdAt: number;
        lastActivityAt: number;
        metadata: Record<string, unknown>;
    } | null> {
        const entity = await this.storageRepository.getById(sessionId);
        if (!entity) return null;
        return JSON.parse(entity.data);
    }

    async getByConversationId(conversationId: string): Promise<Array<{
        sessionId: string;
        conversationId: string;
        state: string;
        createdAt: number;
        lastActivityAt: number;
        metadata: Record<string, unknown>;
    }>> {
        const entities = await this.storageRepository.getAll();
        return entities
            .map(e => JSON.parse(e.data))
            .filter((s: any) => s.conversationId === conversationId);
    }

    async delete(sessionId: string): Promise<void> {
        await this.storageRepository.delete(sessionId);
    }

    async exists(sessionId: string): Promise<boolean> {
        return this.storageRepository.exists(sessionId);
    }
}
