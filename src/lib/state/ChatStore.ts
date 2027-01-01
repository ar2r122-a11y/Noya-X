import { create } from "zustand";

export interface ChatMessage {
    id: string;
    conversationId: string;
    sessionId: string;
    authorId: string;
    role: string;
    content: string;
    timestamp: number;
    images?: Array<{
        uri: string;
        width: number;
        height: number;
        mimeType: string;
    }>;
    isStreaming?: boolean;
    isError?: boolean;
    isRegenerating?: boolean;
}

export interface StorySceneState {
    storyId: string | null;
    currentSceneId: string | null;
    currentSceneTitle: string | null;
    currentSceneDescription: string | null;
    choices: Array<{ choiceId: string; text: string; targetSceneId: string }>;
    quests: Array<{
        questId: string;
        title: string;
        description: string;
        status: string;
        progress: number;
        objectives: Array<{
            objectiveId: string;
            description: string;
            status: string;
            progress: number;
        }>;
    }>;
    storyProgress: {
        currentChapterId: string | null;
        completedScenes: string[];
        activeQuests: string[];
        completedQuests: string[];
    } | null;
}

export interface WorldContextState {
    currentLocation: string | null;
    timeOfDay: string | null;
    weather: string | null;
    environment: string | null;
    participatingCharacters: Array<{
        characterId: string;
        name: string;
        status: string;
        avatarUri: string | null;
    }>;
}

export interface ChatState {
    messages: ChatMessage[];
    conversationId: string | null;
    sessionId: string | null;
    isLoading: boolean;
    isStreaming: boolean;
    isGeneratingImage: boolean;
    isSpeaking: boolean;
    error: string | null;
    streamingMessageId: string | null;
    storyScene: StorySceneState;
    worldContext: WorldContextState;
    characterId: string | null;
    characterName: string | null;
    characterAvatarUri: string | null;

    setMessages: (messages: ChatMessage[]) => void;
    addMessage: (message: ChatMessage) => void;
    updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
    removeMessage: (id: string) => void;
    setConversationId: (conversationId: string | null) => void;
    setSessionId: (sessionId: string | null) => void;
    setLoading: (loading: boolean) => void;
    setStreaming: (streaming: boolean) => void;
    setStreamingMessageId: (id: string | null) => void;
    setGeneratingImage: (generating: boolean) => void;
    setSpeaking: (speaking: boolean) => void;
    setError: (error: string | null) => void;
    clearChat: () => void;
    setStoryScene: (scene: Partial<StorySceneState>) => void;
    setWorldContext: (context: Partial<WorldContextState>) => void;
    setCharacterContext: (context: { characterId: string; name: string; avatarUri: string | null }) => void;
    /** Messages this device already kept for one character, without opening it. */
    threadMessages: (characterId: string) => ChatMessage[];
    /** Merge messages that came from the account into one character's thread. */
    mergeThreadMessages: (characterId: string, incoming: ChatMessage[]) => void;
}

/**
 * Conversations survive a reload, one thread per character.
 *
 * The first version kept a single conversation for the whole browser, so
 * talking to a second character silently threw the first one away. v2 keeps a
 * thread per character and remembers which one was open. The old single-thread
 * copy is read once and folded into the new shape, so nothing already in the
 * browser is lost.
 */
const STORAGE_KEY = "nova-x-chat-v1";
const STORAGE_KEY_V2 = "nova-x-chat-v2";
const MAX_PERSISTED_MESSAGES = 200;

interface PersistedThread {
    messages: ChatMessage[];
    conversationId: string | null;
    sessionId: string | null;
    characterName: string | null;
    characterAvatarUri: string | null;
}

interface PersistedChatV2 {
    threads: Record<string, PersistedThread>;
    characterId: string | null;
}

interface PersistedChatV1 {
    messages: ChatMessage[];
    conversationId: string | null;
    sessionId: string | null;
    characterId: string | null;
    characterName: string | null;
    characterAvatarUri: string | null;
}

/** A message that is worth keeping and showing. */
function isRealMessage(message: ChatMessage): boolean {
    return Boolean(message && message.content && message.content.trim() && !message.isError);
}

/** Same speaker saying the same words is the same message, whichever copy it came from. */
function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
    const byId = new Map<string, ChatMessage>();
    const byWords = new Map<string, ChatMessage>();
    for (const message of [...existing, ...incoming]) {
        if (!message || !message.id) continue;
        const words = `${message.role}|${(message.content || "").trim()}`;
        if (byId.has(message.id)) continue;
        const twin = byWords.get(words);
        if (twin && twin.role === message.role) continue;
        byId.set(message.id, message);
        byWords.set(words, message);
    }
    return [...byId.values()].sort((a, b) => a.timestamp - b.timestamp).slice(-MAX_PERSISTED_MESSAGES);
}

function readV1(): Partial<PersistedChatV1> {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as PersistedChatV1;
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function readPersisted(): PersistedChatV2 {
    if (typeof window === "undefined") return { threads: {}, characterId: null };
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY_V2);
        if (raw) {
            const parsed = JSON.parse(raw) as PersistedChatV2;
            if (parsed && typeof parsed === "object" && parsed.threads) {
                return { threads: parsed.threads, characterId: parsed.characterId ?? null };
            }
        }
    } catch {
        // a broken v2 copy falls through to the v1 copy below
    }
    const legacy = readV1();
    const threads: Record<string, PersistedThread> = {};
    if (legacy.characterId && Array.isArray(legacy.messages) && legacy.messages.length > 0) {
        threads[legacy.characterId] = {
            messages: legacy.messages,
            conversationId: legacy.conversationId ?? null,
            sessionId: legacy.sessionId ?? null,
            characterName: legacy.characterName ?? null,
            characterAvatarUri: legacy.characterAvatarUri ?? null,
        };
    }
    return { threads, characterId: legacy.characterId ?? null };
}

/** Every thread this device has, kept in memory so a write never drops the others. */
const threads: Record<string, PersistedThread> = { ...readPersisted().threads };

function writePersisted(state: {
    messages: ChatMessage[];
    conversationId: string | null;
    sessionId: string | null;
    characterId: string | null;
    characterName: string | null;
    characterAvatarUri: string | null;
}) {
    if (typeof window === "undefined") return;
    if (state.characterId) {
        threads[state.characterId] = {
            messages: state.messages.slice(-MAX_PERSISTED_MESSAGES),
            conversationId: state.conversationId,
            sessionId: state.sessionId,
            characterName: state.characterName,
            characterAvatarUri: state.characterAvatarUri,
        };
    }
    try {
        const payload: PersistedChatV2 = {
            threads: Object.fromEntries(
                Object.entries(threads).map(([id, thread]) => [
                    id,
                    { ...thread, messages: thread.messages.slice(-MAX_PERSISTED_MESSAGES) },
                ])
            ),
            characterId: state.characterId,
        };
        window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch {
        // quota or private mode: the session still works, it just will not restore
    }
}

const boot = readPersisted();
const bootThread = boot.characterId ? threads[boot.characterId] : undefined;

/** The conversation as this device last wrote it, for anything outside the chat page. */
export function readPersistedChat(): Partial<PersistedChatV1> {
    if (!boot.characterId) return {};
    const thread = threads[boot.characterId];
    return {
        messages: thread?.messages ?? [],
        conversationId: thread?.conversationId ?? null,
        sessionId: thread?.sessionId ?? null,
        characterId: boot.characterId,
        characterName: thread?.characterName ?? null,
        characterAvatarUri: thread?.characterAvatarUri ?? null,
    };
}

/** Every message this device kept for a character, newest last. */
export function readThreadMessages(characterId: string): ChatMessage[] {
    return threads[characterId]?.messages ?? [];
}

export const useChatStore = create<ChatState>((set, get) => ({
    messages: bootThread?.messages ?? [],
    conversationId: bootThread?.conversationId ?? null,
    sessionId: bootThread?.sessionId ?? null,
    isLoading: false,
    isStreaming: false,
    isGeneratingImage: false,
    isSpeaking: false,
    error: null,
    streamingMessageId: null,
    storyScene: {
        storyId: null,
        currentSceneId: null,
        currentSceneTitle: null,
        currentSceneDescription: null,
        choices: [],
        quests: [],
        storyProgress: null,
    },
    worldContext: {
        currentLocation: null,
        timeOfDay: null,
        weather: null,
        environment: null,
        participatingCharacters: [],
    },
    characterId: boot.characterId ?? null,
    characterName: bootThread?.characterName ?? null,
    characterAvatarUri: bootThread?.characterAvatarUri ?? null,

    setMessages: (messages) => set({ messages }),
    addMessage: (message) => set((state) => ({
        messages: [...state.messages, message]
    })),
    updateMessage: (id, updates) => set((state) => ({
        messages: state.messages.map((m) => (m.id === id ? { ...m, ...updates } : m))
    })),
    removeMessage: (id) => set((state) => ({
        messages: state.messages.filter((m) => m.id !== id)
    })),
    setConversationId: (conversationId) => set({ conversationId }),
    setSessionId: (sessionId) => set({ sessionId }),
    setLoading: (isLoading) => set({ isLoading }),
    setStreaming: (isStreaming) => set({ isStreaming }),
    setStreamingMessageId: (streamingMessageId) => set({ streamingMessageId }),
    setGeneratingImage: (isGeneratingImage) => set({ isGeneratingImage }),
    setSpeaking: (isSpeaking) => set({ isSpeaking }),
    setError: (error) => set({ error }),
    clearChat: () => set((state) => {
        // Empty the thread that is open, and only that one.
        if (state.characterId) {
            threads[state.characterId] = {
                messages: [],
                conversationId: null,
                sessionId: null,
                characterName: state.characterName,
                characterAvatarUri: state.characterAvatarUri,
            };
        }
        return {
            messages: [],
            conversationId: null,
            sessionId: null,
            error: null,
            isStreaming: false,
            isGeneratingImage: false,
            isSpeaking: false,
            streamingMessageId: null,
            storyScene: {
                storyId: null,
                currentSceneId: null,
                currentSceneTitle: null,
                currentSceneDescription: null,
                choices: [],
                quests: [],
                storyProgress: null,
            },
            worldContext: {
                currentLocation: null,
                timeOfDay: null,
                weather: null,
                environment: null,
                participatingCharacters: [],
            },
        };
    }),
    setStoryScene: (scene) => set((state) => ({
        storyScene: { ...state.storyScene, ...scene }
    })),
    setWorldContext: (context) => set((state) => ({
        worldContext: { ...state.worldContext, ...context }
    })),
    setCharacterContext: (context) => set((state) => {
        // Opening another character switches to their own thread instead of
        // inheriting the one that was on screen.
        if (state.characterId && state.characterId !== context.characterId) {
            threads[state.characterId] = {
                messages: state.messages.slice(-MAX_PERSISTED_MESSAGES),
                conversationId: state.conversationId,
                sessionId: state.sessionId,
                characterName: state.characterName,
                characterAvatarUri: state.characterAvatarUri,
            };
        }
        const next = context.characterId !== state.characterId ? threads[context.characterId] : undefined;
        const sameThread = context.characterId === state.characterId;
        return {
            characterId: context.characterId,
            characterName: context.name || next?.characterName || (sameThread ? state.characterName : null),
            characterAvatarUri: context.avatarUri || next?.characterAvatarUri || (sameThread ? state.characterAvatarUri : null),
            messages: next?.messages ?? (sameThread ? state.messages : []),
            conversationId: next?.conversationId ?? (sameThread ? state.conversationId : null),
            sessionId: next?.sessionId ?? (sameThread ? state.sessionId : null),
        };
    }),
    threadMessages: (characterId) => threads[characterId]?.messages ?? [],
    mergeThreadMessages: (characterId, incoming) => {
        const existing = threads[characterId]?.messages ?? [];
        const merged = mergeMessages(existing.filter(isRealMessage), incoming.filter(isRealMessage));
        threads[characterId] = {
            messages: merged,
            conversationId: threads[characterId]?.conversationId ?? null,
            sessionId: threads[characterId]?.sessionId ?? null,
            characterName: threads[characterId]?.characterName ?? null,
            characterAvatarUri: threads[characterId]?.characterAvatarUri ?? null,
        };
        const state = get();
        if (state.characterId === characterId) {
            set({ messages: merged });
        }
        writePersisted({
            messages: state.messages,
            conversationId: state.conversationId,
            sessionId: state.sessionId,
            characterId: state.characterId,
            characterName: state.characterName,
            characterAvatarUri: state.characterAvatarUri,
        });
    },
}));

useChatStore.subscribe((state) => {
    writePersisted({
        messages: state.messages,
        conversationId: state.conversationId,
        sessionId: state.sessionId,
        characterId: state.characterId,
        characterName: state.characterName,
        characterAvatarUri: state.characterAvatarUri,
    });
});
