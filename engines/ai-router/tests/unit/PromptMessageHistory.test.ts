import { describe, it, expect, vi, afterEach } from "vitest";
import { OpenRouterAiProvider } from "../../src/Infrastructure/Providers/OpenRouterAiProvider";

function okResponse() {
    return new Response(
        JSON.stringify({ model: "test-model", choices: [{ message: { content: "ok" }, finish_reason: "stop" }] }),
        { status: 200, headers: { "Content-Type": "application/json" } }
    );
}

function requestWith(history: Array<{ role: "user" | "assistant" | "system" | "tool"; content: string }>, prompt: string) {
    return {
        prompt,
        model: "test-model",
        maxTokens: 100,
        temperature: 0.7,
        context: { systemPrompt: "You are the character.", conversationHistory: history }
    };
}

describe("OpenRouterAiProvider message history", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("does not send the user's message twice when the history already ends with it", async () => {
        const fetchMock = vi.fn(async () => okResponse());
        vi.stubGlobal("fetch", fetchMock);

        const provider = new OpenRouterAiProvider({ serverEndpoint: "/api/ai/chat" });
        await provider.executePrompt(
            requestWith(
                [
                    { role: "user", content: "who are you" },
                    { role: "assistant", content: "I am Huda." },
                    { role: "user", content: "what did you say first" }
                ],
                "what did you say first"
            ) as never
        );

        const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
        const asked = body.messages.filter((m: { content: string }) => m.content === "what did you say first");
        expect(asked).toHaveLength(1);
        expect(body.messages[body.messages.length - 1]).toEqual({ role: "user", content: "what did you say first" });
    });

    it("sends the character sheet once, not twice, when the prompt already carries it", async () => {
        const fetchMock = vi.fn(async () => okResponse());
        vi.stubGlobal("fetch", fetchMock);

        const provider = new OpenRouterAiProvider({ serverEndpoint: "/api/ai/chat" });
        const sheet = "Name: Zeynab Farouk\nTraits:\n- Curious: 0.80";
        await provider.executePrompt({
            prompt: "hello",
            model: "test-model",
            maxTokens: 100,
            temperature: 0.7,
            context: {
                characterContext: sheet,
                memoryContext: "Recent Memories: None",
                systemPrompt: `${sheet}\n\nRecent Memories: None\n\nYou are the character described above.`,
                conversationHistory: [{ role: "user", content: "hello" }]
            }
        } as never);

        const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
        const withSheet = body.messages.filter((m: { content: string }) => m.content.includes("Zeynab Farouk"));
        expect(withSheet).toHaveLength(1);
    });

    it("still appends the prompt when the history ends on an assistant turn", async () => {
        const fetchMock = vi.fn(async () => okResponse());
        vi.stubGlobal("fetch", fetchMock);

        const provider = new OpenRouterAiProvider({ serverEndpoint: "/api/ai/chat" });
        await provider.executePrompt(
            requestWith([{ role: "user", content: "hello" }, { role: "assistant", content: "hi" }], "hello again") as never
        );

        const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
        expect(body.messages[body.messages.length - 1]).toEqual({ role: "user", content: "hello again" });
        expect(body.messages.filter((m: { content: string }) => m.content === "hello again")).toHaveLength(1);
    });
});
