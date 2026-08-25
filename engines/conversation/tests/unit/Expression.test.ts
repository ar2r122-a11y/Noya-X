import { describe, it, expect, vi } from "vitest";
import type { IEventBus } from "@nova-x-ai/core";
import { AIRouter } from "@nova-x-ai/ai-router";
import { ConversationEngine } from "../../src/Presentation/ConversationEngine";
import { IConversationContextBuilder } from "../../src/Domain/Services/ConversationContextBuilder";

describe("Expression Context", () => {
    const eventBus = {
        publish: async () => {},
        subscribe: () => {}
    } as unknown as IEventBus;

    it("should include expression instruction in system prompt when character context is present", async () => {
        const router = new AIRouter();
        let capturedRequest: any;
        router.registerProvider({
            id: { value: "fake" },
            name: "Fake",
            capabilities: { supportsStreaming: true, supportsTools: false, maxContextTokens: 4096, supportedModels: ["fake"] },
            isAvailable: () => true,
            getHealth: () => ({ status: "healthy", failureCount: 0, lastFailure: 0 }),
            executePrompt: async (request: any) => {
                capturedRequest = request;
                return { content: "Echo", model: request.model, providerId: "fake", usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 }, finishReason: "stop", latencyMs: 1 };
            },
            executePromptStream: async function* () {},
            markHealthy: () => {},
            markUnhealthy: () => {},
            getBudget: () => ({ validate: () => {} })
        } as any, 1, true);

        const contextBuilder = {
            buildContext: async () => ({
                memoryContext: "Memory: test memory",
                emotionContext: "Current Emotion: joy\nMood: happy\nStability: 0.95\nExpression Style: animated\nPhysical Demeanor: energetic",
                relationshipContext: "Relationship: friend",
                worldContext: "World: earth",
                storyContext: "Story: hero",
                characterContext: "Name: Test Character\nTone: warm"
            })
        } as unknown as IConversationContextBuilder;

        const engine = new ConversationEngine(eventBus, router, contextBuilder);
        await engine.startSession({
            conversationId: "conv-expr",
            ownerId: "char-1",
            participantIds: ["char-1"],
            claims: { roles: ["user"], permissions: [] }
        });
        await engine.postMessage({
            conversationId: "conv-expr",
            sessionId: "session-1",
            authorId: "char-1",
            content: "Hello",
            role: "user",
            claims: { roles: ["user"], permissions: [] }
        });
        await engine.executeTurn({
            conversationId: "conv-expr",
            sessionId: "session-1",
            requesterId: "char-1",
            claims: { roles: ["user"], permissions: [] }
        });

        expect(capturedRequest).toBeDefined();
        expect(capturedRequest.context.systemPrompt).toContain("Stay completely in character");
        expect(capturedRequest.context.systemPrompt).toContain("*action or expression*");
        expect(capturedRequest.context.systemPrompt).toContain("Expression Style: animated");
        expect(capturedRequest.context.emotionContext).toContain("Physical Demeanor: energetic");
    });

    it("should not include expression instruction when no character context", async () => {
        const router = new AIRouter();
        let capturedRequest: any;
        router.registerProvider({
            id: { value: "fake" },
            name: "Fake",
            capabilities: { supportsStreaming: true, supportsTools: false, maxContextTokens: 4096, supportedModels: ["fake"] },
            isAvailable: () => true,
            getHealth: () => ({ status: "healthy", failureCount: 0, lastFailure: 0 }),
            executePrompt: async (request: any) => {
                capturedRequest = request;
                return { content: "Echo", model: request.model, providerId: "fake", usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 }, finishReason: "stop", latencyMs: 1 };
            },
            executePromptStream: async function* () {},
            markHealthy: () => {},
            markUnhealthy: () => {},
            getBudget: () => ({ validate: () => {} })
        } as any, 1, true);

        const engine = new ConversationEngine(eventBus, router);
        await engine.startSession({
            conversationId: "conv-nochar",
            ownerId: "char-1",
            participantIds: ["char-1"],
            claims: { roles: ["user"], permissions: [] }
        });
        await engine.postMessage({
            conversationId: "conv-nochar",
            sessionId: "session-1",
            authorId: "char-1",
            content: "Hello",
            role: "user",
            claims: { roles: ["user"], permissions: [] }
        });
        await engine.executeTurn({
            conversationId: "conv-nochar",
            sessionId: "session-1",
            requesterId: "char-1",
            claims: { roles: ["user"], permissions: [] }
        });

        expect(capturedRequest).toBeDefined();
        expect(capturedRequest.context.systemPrompt).toBe("You are a helpful assistant.");
        expect(capturedRequest.context.systemPrompt).not.toContain("*action or expression*");
    });
});
