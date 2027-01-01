import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { SHELL_STRINGS, useAppLang } from "../lib/shellStrings";
import { num } from "../lib/createStrings";
import { useChatStore } from "../lib/state/ChatStore";
import { parseMessageSegments } from "../lib/presentation/parseMessageSegments";
import { ConversationEngineClient } from "../lib/engine/ConversationEngineClient";
import { ImageEngineClient } from "../lib/engine/ImageEngineClient";
import { VoiceEngineClient } from "../lib/engine/VoiceEngineClient";
import { StoryEngineClient } from "../lib/engine/StoryEngineClient";
import { CharacterEngineClient } from "../lib/engine/CharacterEngineClient";
import clsx from "clsx";
import { useAppStore } from "../lib/state/CharacterStore";
import { useStoryStore, currentChapterOf } from "../lib/state/StoryStore";
import { useMemoryStore, summarizeConversation } from "../lib/state/MemoryStore";
import { usePreferencesStore, PROVIDER_OPTIONS } from "../lib/state/PreferencesStore";
import { detectImageIntent } from "../lib/engine/chatImageIntent";
import { avatarFor } from "../lib/avatarFallback";
import { splitMessage } from "../lib/presentation/parseMessageSegments";
import { speakReply, stopSpeaking } from "../lib/engine/SpeechClient";
import { generatePortrait } from "../lib/engine/PortraitGenerator";
import "../styles/chat-design.css";

export default function Chat() {
    const lang = useAppLang();
    const shell = SHELL_STRINGS[lang];
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const characterId = searchParams.get("characterId") || "";

    const messages = useChatStore((s) => s.messages);
    const conversationId = useChatStore((s) => s.conversationId);
    const sessionId = useChatStore((s) => s.sessionId);
    const isLoading = useChatStore((s) => s.isLoading);
    const isStreaming = useChatStore((s) => s.isStreaming);
    const isGeneratingImage = useChatStore((s) => s.isGeneratingImage);
    const isSpeaking = useChatStore((s) => s.isSpeaking);
    const error = useChatStore((s) => s.error);
    const streamingMessageId = useChatStore((s) => s.streamingMessageId);
    const storyScene = useChatStore((s) => s.storyScene);
    const worldContext = useChatStore((s) => s.worldContext);
    const storeCharacterId = useChatStore((s) => s.characterId);
    const characterName = useChatStore((s) => s.characterName);
    const characterAvatarUri = useChatStore((s) => s.characterAvatarUri);
    // Locally created characters keep their portrait in the app store; the engine
    // profile has no avatar field, so use the picked candidate as a fallback.
    const characters = useAppStore((s) => s.characters);
    const ensureStory = useStoryStore((s) => s.ensureStory);
    const recordTurn = useStoryStore((s) => s.recordTurn);
    const localImages = useAppStore((s) => s.images);
    const addGalleryImage = useAppStore((s) => s.addImage);
    const setMemory = useMemoryStore((s) => s.setMemory);
    const choice = usePreferencesStore((s) => (storeCharacterId ? s.byCharacter[storeCharacterId] : undefined));
    const setChoice = usePreferencesStore((s) => s.setChoice);
    const [showProviders, setShowProviders] = useState(false);
    const localAvatar = useMemo(() => {
        const record = localImages.find((img) => img.characterId === characterId);
        if (!record) return null;
        const picked = record.candidates.find((c) => c.id === record.selectedCandidateId) ?? record.candidates[0];
        return picked?.uri ?? null;
    }, [localImages, characterId]);

    const setMessages = useChatStore((s) => s.setMessages);
    const addMessage = useChatStore((s) => s.addMessage);
    const updateMessage = useChatStore((s) => s.updateMessage);
    const removeMessage = useChatStore((s) => s.removeMessage);
    const setConversationId = useChatStore((s) => s.setConversationId);
    const setSessionId = useChatStore((s) => s.setSessionId);
    const setLoading = useChatStore((s) => s.setLoading);
    const setStreaming = useChatStore((s) => s.setStreaming);
    const setStreamingMessageId = useChatStore((s) => s.setStreamingMessageId);
    const setGeneratingImage = useChatStore((s) => s.setGeneratingImage);
    const setSpeaking = useChatStore((s) => s.setSpeaking);
    const setError = useChatStore((s) => s.setError);
    const setStoryScene = useChatStore((s) => s.setStoryScene);
    const setWorldContext = useChatStore((s) => s.setWorldContext);
    const setCharacterContext = useChatStore((s) => s.setCharacterContext);

    const [input, setInput] = useState("");
    /** The character's "How do they speak?" choice, so speech uses their voice. */
    const [voiceStyle, setVoiceStyle] = useState<string>("");
    const [showActions, setShowActions] = useState<string | null>(null);
    const [imagePrompt, setImagePrompt] = useState("");
    const [showImageInput, setShowImageInput] = useState(false);
    const [showStoryPanel, setShowStoryPanel] = useState(false);
    const [showWorldPanel, setShowWorldPanel] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const pictureMessagesRef = useRef<Array<{ id: string; conversationId: string; sessionId: string; authorId: string; role: string; content: string; timestamp: number; images: Array<{ uri: string; width: number; height: number; mimeType: string }> }>>([]);
    const streamAbortRef = useRef<boolean>(false);

    useEffect(() => {
        if (!characterId && !storeCharacterId) {
            navigate("/home");
            return;
        }
        const targetCharacterId = characterId || storeCharacterId;
        if (targetCharacterId && targetCharacterId !== storeCharacterId) {
            // No clearChat here: setCharacterContext switches to the target's own
            // thread. Clearing first emptied the thread that was open, so going
            // back to a character showed an empty conversation.
            setCharacterContext({ characterId: targetCharacterId, name: "", avatarUri: null });
            loadCharacterAndStartConversation(targetCharacterId);
        } else if (targetCharacterId && !conversationId) {
            loadCharacterAndStartConversation(targetCharacterId);
        }
    }, [characterId, storeCharacterId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isStreaming]);

    const loadCharacterAndStartConversation = async (targetCharacterId: string) => {
        setLoading(true);
        setError(null);
        let openingMessage = "";
        try {
            const [charEngine, convEngine] = await Promise.all([
                CharacterEngineClient.getEngine(),
                ConversationEngineClient.getEngine(),
            ]);

            if (charEngine && targetCharacterId) {
                try {
                    const profile = await charEngine.getCharacterById({ characterId: targetCharacterId, requesterId: targetCharacterId });
                    const identity = (profile as any).identity || {};
                    const appearance = (profile as any).appearance || {};
                    setCharacterContext({
                        characterId: targetCharacterId,
                        name: identity.name || targetCharacterId,
                        avatarUri: appearance.avatarUri || localAvatar,
                    });
                    // The voice choice was saved as the speech tempo; the opening
                    // line was saved on the profile. Both are read back here.
                    const storedStyle = (profile as any).voiceProfile?.speechTempo;
                    if (typeof storedStyle === "string" && storedStyle.trim()) setVoiceStyle(storedStyle.trim());
                    openingMessage = ((profile as any).profile?.openingMessage ?? "").trim();
                } catch {
                    setCharacterContext({ characterId: targetCharacterId, name: targetCharacterId, avatarUri: localAvatar });
                }
            }

            const result = await convEngine.startSession({
                conversationId: `conv-${targetCharacterId}`,
                ownerId: targetCharacterId,
                participantIds: [targetCharacterId],
                claims: { roles: ["user"], permissions: ["chat"] }
            });
            setConversationId(result.conversationId);
            setSessionId(result.sessionId);

            // The interface is in one language; the answer has to be in it too.
            // Posted once per conversation so it stays in the history the model
            // reads, and phrased as a standing instruction rather than a message.
            const languageNote = `The app this person is using is set to ${lang === "ar" ? "Arabic" : "English"}. Reply in ${lang === "ar" ? "Arabic (Egyptian, the way people actually speak it)" : "English"} unless they clearly write to you in another language.`;
            const historyNow = await convEngine.getMessageHistory({
                conversationId: result.conversationId,
                requesterId: targetCharacterId,
                limit: 50
            });
            const alreadyTold = historyNow.some((m) => m.role === "system" && m.content?.startsWith("The app this person is using"));
            if (!alreadyTold) {
                await convEngine.postMessage({
                    conversationId: result.conversationId,
                    sessionId: result.sessionId,
                    authorId: "system",
                    content: languageNote,
                    role: "system",
                    claims: { roles: ["user"], permissions: ["chat"] }
                }).catch(() => undefined);
            }

            // What this browser already kept for the thread, read before the
            // engine history replaces it in the store.
            const kept = useChatStore.getState().messages.filter((m) => !m.isError && m.content?.trim());
            let history = await convEngine.getMessageHistory({
                conversationId: result.conversationId,
                requesterId: targetCharacterId,
                limit: 50
            });
            // A new conversation used to open empty even though the character had
            // an opening line: it was shown on the "is ready" screen and dropped.
            // Post it as their first message so it is in the thread and in the
            // history the model reads.
            // The language note is posted first, so the thread is never literally
            // empty by the time this runs; what matters is that the character has
            // not said anything yet. Checking for an empty thread skipped the
            // opening line on every brand-new conversation.
            const characterHasSpoken = history.some((m) => m.role !== "system");
            if (!characterHasSpoken && openingMessage) {
                await convEngine.postMessage({
                    conversationId: result.conversationId,
                    sessionId: result.sessionId,
                    authorId: targetCharacterId,
                    content: openingMessage,
                    role: "assistant",
                    claims: { roles: ["user"], permissions: ["chat"] }
                }).catch(() => undefined);
                history = await convEngine.getMessageHistory({
                    conversationId: result.conversationId,
                    requesterId: targetCharacterId,
                    limit: 50
                });
            }
            const historyMessages = history.filter((m) => m.role !== "system").map((m) => ({
                    id: m.messageId,
                    conversationId: m.conversationId,
                    sessionId: m.sessionId,
                    authorId: m.authorId,
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp,
                }));
            // The browser's own copy is the source of truth for what was said: the
            // engine can come back with less (a save that did not land, a turn that
            // never finished), and showing only that is how a thread vanished on
            // reload. Both copies are merged, de-duplicated by speaker and words.
            const seen = new Map<string, (typeof historyMessages)[number]>();
            for (const message of [...kept, ...historyMessages]) {
                seen.set(`${message.role}|${message.content}`, message);
            }
            // Pictures generated in this conversation live only in the client, so
            // they are merged back after the engine returns its history.
            const merged = [...seen.values(), ...pictureMessagesRef.current].sort((a, b) => a.timestamp - b.timestamp);
            setMessages(merged);

            // The engine can come back with fewer messages than the browser kept
            // (a save that did not land, a turn that never finished). Replay what
            // the browser has so the thread and the character's memory survive a
            // reload instead of showing only the opening line.
            if (kept.length > history.length) {
                for (const message of kept.slice(-40)) {
                    await convEngine.postMessage({
                        conversationId: result.conversationId,
                        sessionId: result.sessionId,
                        authorId: message.role === "user" ? "user" : targetCharacterId,
                        content: message.content,
                        role: message.role === "user" ? "user" : "assistant",
                        claims: { roles: ["user"], permissions: ["chat"] }
                    }).catch(() => undefined);
                }
                history = await convEngine.getMessageHistory({
                    conversationId: result.conversationId,
                    requesterId: targetCharacterId,
                    limit: 50
                });
            }

            const memory = useMemoryStore.getState().getMemory(targetCharacterId);
            if (history.length === 0 && memory?.summary) {
                await convEngine.postMessage({
                    conversationId: result.conversationId,
                    sessionId: result.sessionId,
                    authorId: targetCharacterId,
                    content: `What you remember about this conversation so far: ${memory.summary}`,
                    role: "system",
                    claims: { roles: ["user"], permissions: ["chat"] }
                }).catch(() => undefined);
            }

            loadStoryContext(targetCharacterId);
            loadWorldContext(targetCharacterId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to start conversation");
        } finally {
            setLoading(false);
        }
    };

    const loadStoryContext = async (charId: string) => {
        try {
            const character = characters.find((c) => c.id === charId);
            ensureStory(character ?? { id: charId, name: characterName || "They" });
            const story = useStoryStore.getState().stories[charId];
            const chapter = currentChapterOf(story);
            if (!story || !chapter) return;
            const done = story.chapters.filter((c) => c.status === "done").length;
            setStoryScene({
                storyId: story.characterId,
                currentSceneId: chapter.id,
                currentSceneTitle: chapter.sceneTitle,
                currentSceneDescription: chapter.sceneDescription,
                choices: [],
                quests: [],
                storyProgress: {
                    currentChapterId: chapter.id,
                    completedScenes: story.chapters.filter((c) => c.status === "done").map((c) => c.id),
                    activeQuests: [],
                    completedQuests: [],
                    currentChapterTitle: chapter.title,
                    chapterNumber: chapter.order,
                    chapterCount: story.chapters.length,
                    chaptersDone: done,
                    turns: story.turns,
                    hook: chapter.hook,
                } as any,
            });
            setWorldContext({ currentLocation: chapter.location, participatingCharacters: [] });
        } catch {
            // story context unavailable
        }
    };

    const loadWorldContext = async (charId: string) => {
        const story = useStoryStore.getState().stories[charId];
        const chapter = currentChapterOf(story);
        if (chapter) setWorldContext({ currentLocation: chapter.location, participatingCharacters: [] });
    };

    const sendCharacterPicture = async (asked: string) => {
        if (!storeCharacterId) return;
        const character = characters.find((c) => c.id === storeCharacterId);
        const description = character?.appearance?.visualDescription || character?.description || "";
        const reference = characterAvatarUri || localAvatar || undefined;
        try {
            // The picture has to be the same person: pass the current portrait as a
            // reference, and keep the prompt about the pose rather than the face.
            const result = await generatePortrait(
                { description, name: character?.name },
                {
                    referenceImage: reference,
                    prompt: reference
                        ? `Same person as the reference portrait, new photograph. ${description || "Keep the exact look from the reference."} Only the pose and expression change.`
                        : undefined,
                }
            );
            if (!result) return;
            const pictureMessage = {
                id: `msg-img-${Date.now()}`,
                conversationId: conversationId || "",
                sessionId: sessionId || "",
                authorId: storeCharacterId,
                role: "assistant",
                content: "Here — just now.",
                timestamp: Date.now(),
                images: [{ uri: result.dataUri, width: 512, height: 680, mimeType: "image/jpeg" }],
            };
            pictureMessagesRef.current = [...pictureMessagesRef.current, pictureMessage];
            addMessage(pictureMessage);
            addGalleryImage({
                id: `img-${Date.now()}`,
                characterId: storeCharacterId,
                prompt: `${character?.name ?? "character"}: ${asked}`,
                candidates: [{ id: "picked", uri: result.dataUri, score: 1, width: 512, height: 680 }],
                selectedCandidateId: "picked",
                status: "Completed",
                createdAt: Date.now(),
            });
        } catch {
            // a failed picture never blocks the reply
        }
    };

    const handleSend = async () => {
        if (!input.trim() || !conversationId || !sessionId || !storeCharacterId) return;
        const tempId = `msg-${Date.now()}`;
        const userMessage = {
            id: tempId,
            conversationId,
            sessionId,
            authorId: storeCharacterId,
            role: "user",
            content: input.trim(),
            timestamp: Date.now(),
        };
        addMessage(userMessage);
        setInput("");
        setStreaming(true);
        setStreamingMessageId(tempId);
        setError(null);

        try {
            const engine = await ConversationEngineClient.getEngine();
            recordTurn(storeCharacterId);
            await loadStoryContext(storeCharacterId);

            // "Send me a picture" — no chat model to classify it yet, so the intent
            // comes from chatImageIntent and the picture uses the character's own look.
            if (detectImageIntent(userMessage.content)) {
                void sendCharacterPicture(userMessage.content);
            }

            await engine.postMessage({
                conversationId,
                sessionId,
                authorId: storeCharacterId,
                content: userMessage.content,
                role: "user",
                claims: { roles: ["user"], permissions: ["chat"] }
            });

            streamAbortRef.current = false;
            await engine.executeTurn({
                conversationId,
                sessionId,
                requesterId: storeCharacterId,
                claims: { roles: ["user"], permissions: ["chat"] }
            });

            if (!streamAbortRef.current) {
                const history = await engine.getMessageHistory({
                    conversationId,
                    requesterId: storeCharacterId,
                    limit: 50
                });
            setMessages(
                [...history.filter((m) => m.role !== "system").map((m) => ({
                    id: m.messageId,
                    conversationId: m.conversationId,
                    sessionId: m.sessionId,
                    authorId: m.authorId,
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp,
                    images: (m.metadata?.images as any) || undefined,
                })), ...pictureMessagesRef.current].sort((a, b) => a.timestamp - b.timestamp)
            );
            }
        } catch (err) {
            if (!streamAbortRef.current) {
                setError(err instanceof Error ? err.message : "Failed to send message");
                updateMessage(tempId, { isError: true });
            }
        } finally {
            if (!streamAbortRef.current) {
                setStreaming(false);
                setStreamingMessageId(null);
            }
            void refreshMemory();
        }
    };

    /** Keeps a short recap of the conversation so the character remembers it later. */
    const refreshMemory = async () => {
        if (!storeCharacterId) return;
        const all = useChatStore.getState().messages.filter((m) => !m.isError && m.content?.trim());
        if (all.length < 10 || all.length % 10 !== 0) return;
        const summary = await summarizeConversation(
            characterName || "the character",
            all.slice(-20).map((m) => ({ role: m.role, content: m.content }))
        );
        if (summary) setMemory(storeCharacterId, summary, all.length);
    };

    const handleRegenerate = async (messageId: string) => {
        if (!conversationId || !sessionId || !storeCharacterId) return;
        updateMessage(messageId, { isRegenerating: true });
        setLoading(true);
        setError(null);
        try {
            const engine = await ConversationEngineClient.getEngine();
            await engine.retryTurn({
                conversationId,
                sessionId,
                requesterId: storeCharacterId,
                claims: { roles: ["user"], permissions: ["chat"] }
            });
            const history = await engine.getMessageHistory({
                conversationId,
                requesterId: storeCharacterId,
                limit: 50
            });
            setMessages(
                [...history.filter((m) => m.role !== "system").map((m) => ({
                    id: m.messageId,
                    conversationId: m.conversationId,
                    sessionId: m.sessionId,
                    authorId: m.authorId,
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp,
                    images: (m.metadata?.images as any) || undefined,
                })), ...pictureMessagesRef.current].sort((a, b) => a.timestamp - b.timestamp)
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to regenerate");
        } finally {
            setLoading(false);
            updateMessage(messageId, { isRegenerating: false });
        }
    };

    const handleRetry = async () => {
        if (!conversationId || !sessionId || !storeCharacterId) return;
        setLoading(true);
        setError(null);
        try {
            const engine = await ConversationEngineClient.getEngine();
            await engine.retryTurn({
                conversationId,
                sessionId,
                requesterId: storeCharacterId,
                claims: { roles: ["user"], permissions: ["chat"] }
            });
            const history = await engine.getMessageHistory({
                conversationId,
                requesterId: storeCharacterId,
                limit: 50
            });
            setMessages(
                [...history.filter((m) => m.role !== "system").map((m) => ({
                    id: m.messageId,
                    conversationId: m.conversationId,
                    sessionId: m.sessionId,
                    authorId: m.authorId,
                    role: m.role,
                    content: m.content,
                    timestamp: m.timestamp,
                    images: (m.metadata?.images as any) || undefined,
                })), ...pictureMessagesRef.current].sort((a, b) => a.timestamp - b.timestamp)
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to retry");
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async (messageId: string, text: string) => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                setCopiedId(messageId);
                setTimeout(() => setCopiedId((prev) => (prev === messageId ? null : prev)), 1500);
                return;
            }
        } catch {
            // fall through to legacy copy
        }
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        try {
            document.execCommand("copy");
            setCopiedId(messageId);
            setTimeout(() => setCopiedId((prev) => (prev === messageId ? null : prev)), 1500);
        } finally {
            document.body.removeChild(textarea);
        }
    };

    const handleDelete = (messageId: string) => {
        if (confirmDeleteId === messageId) {
            removeMessage(messageId);
            setShowActions(null);
            setConfirmDeleteId(null);
        } else {
            setConfirmDeleteId(messageId);
            setTimeout(() => setConfirmDeleteId((prev) => (prev === messageId ? null : prev)), 3000);
        }
    };

    const handleGenerateImage = async () => {
        if (!imagePrompt.trim() || !storeCharacterId) return;
        setGeneratingImage(true);
        setShowImageInput(false);
        setImagePrompt("");
        try {
            const engine = await ImageEngineClient.getEngine();
            const result = await engine.generateImage({
                sessionId: storeCharacterId,
                ownerId: storeCharacterId,
                prompt: imagePrompt.trim(),
                negativePrompt: "",
                mode: "textToImage",
                aspectRatio: "1:1",
                width: 512,
                height: 512,
                candidateCount: 4,
                claims: { roles: ["user"], permissions: ["generate"] }
            });
            const asset = result.assets.find((a) => a.isPrimary) || result.assets[0];
            if (asset) {
                const imageMessage = {
                    id: `img-${Date.now()}`,
                    conversationId: conversationId || "",
                    sessionId: sessionId || "",
                    authorId: "system",
                    role: "assistant",
                    content: `Generated image: ${result.prompt}`,
                    timestamp: Date.now(),
                    images: [{
                        uri: asset.uri,
                        width: asset.width,
                        height: asset.height,
                        mimeType: asset.mimeType,
                    }],
                };
                addMessage(imageMessage);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate image");
        } finally {
            setGeneratingImage(false);
        }
    };

    const handleSpeak = async (text: string) => {
        if (!storeCharacterId) return;
        const localCharacter = characters.find((c) => c.id === storeCharacterId);
        const style =
            voiceStyle ||
            localCharacter?.personality?.speakingStyle ||
            localCharacter?.voice?.tone ||
            "";
        // Only the spoken part is sent for synthesis; the stage direction travels
        // as voice direction instead of being pronounced.
        if (isSpeaking) {
            stopSpeaking();
            setSpeaking(false);
            return;
        }
        setSpeaking(true);
        try {
            await speakReply(text, undefined, style || undefined);
        } catch (err) {
            console.error("Voice playback failed:", err);
        } finally {
            setSpeaking(false);
        }
    };

    const handleChoice = async (choiceId: string, targetSceneId: string) => {
        if (!storeCharacterId || !storyScene.storyId) return;
        try {
            const engine = await StoryEngineClient.getEngine();
            if (!engine) return;
            await engine.selectChoice({
                storyId: storyScene.storyId,
                sceneId: storyScene.currentSceneId || "",
                choiceId,
                branchId: "",
                claims: { roles: ["user"] }
            });
            await loadStoryContext(storeCharacterId);
        } catch {
            // choice failed
        }
    };

    const handleStopStreaming = () => {
        streamAbortRef.current = true;
        setStreaming(false);
        setStreamingMessageId(null);
        ConversationEngineClient.getEngine().then((engine) => {
            if (engine && conversationId && sessionId) {
                engine.cancelStream({
                    conversationId,
                    sessionId,
                    requesterId: storeCharacterId || "",
                    claims: { roles: ["user"], permissions: ["chat"] }
                }).catch(() => {});
            }
        });
    };

    const isLastMessageUser = messages.length > 0 && messages[messages.length - 1].role === "user";
    const showTypingIndicator = isStreaming || (isLoading && isLastMessageUser);

    return (
        <div className="chat-page">
            <div className="chat-header">
                <div className="chat-header-left">
                    <button className="icon-btn" onClick={() => navigate("/home")} aria-label={shell.back}>
                        {lang === "ar" ? "→" : "←"}
                    </button>
                    <div className="chat-character-presence">
                        <div className="chat-avatar">
                            {avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId) ? (
                                <img src={avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId)} alt={characterName || "Character"} />
                            ) : (
                                <span className="chat-avatar-placeholder">
                                    {(characterName || "?").charAt(0).toUpperCase()}
                                </span>
                            )}
                            <span className="chat-status-dot" />
                        </div>
                        <div className="chat-character-info">
                            <h2 className="chat-character-name">{characterName || "Chat"}</h2>
                            <span className="chat-character-status">
                                {isStreaming ? shell.typing : isSpeaking ? shell.speaking : shell.online}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="chat-header-actions">
                    <button
                        className={clsx("icon-btn", { active: showStoryPanel })}
                        onClick={() => { setShowStoryPanel(!showStoryPanel); setShowWorldPanel(false); }}
                        aria-label="Story"
                        title="Story"
                    >
                        <span className="material-symbols-outlined" aria-hidden="true">auto_stories</span>
                    </button>
                    <button
                        className={clsx("icon-btn", { active: showWorldPanel })}
                        onClick={() => { setShowWorldPanel(!showWorldPanel); setShowStoryPanel(false); }}
                        aria-label="World"
                        title="World"
                    >
                        <span className="material-symbols-outlined" aria-hidden="true">public</span>
                    </button>
                    <button
                        className={clsx("icon-btn", { active: showProviders })}
                        onClick={() => setShowProviders(!showProviders)}
                        aria-label="AI providers"
                        title="AI providers"
                    >
                        <span className="material-symbols-outlined" aria-hidden="true">tune</span>
                    </button>
                    <button className="icon-btn" onClick={() => navigate("/gallery")} aria-label="Gallery" title="Gallery">
                        <span className="material-symbols-outlined" aria-hidden="true">photo_library</span>
                    </button>
                </div>
            </div>

            {showProviders && storeCharacterId && (
                <div className="chat-providers">
                    {(["chat", "image", "voice"] as const).map((kind) => (
                        <label key={kind} className="chat-provider-row">
                            <span>{kind === "chat" ? "Chat" : kind === "image" ? "Images" : "Voice"}</span>
                            <select
                                value={choice?.[kind] ?? ""}
                                onChange={(e) => setChoice(storeCharacterId, { [kind]: e.target.value })}
                            >
                                {PROVIDER_OPTIONS[kind].map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                    ))}
                </div>
            )}

            <div className="chat-body">
                {(showStoryPanel || showWorldPanel) && (
                    <div className="chat-side-panel">
                        {showStoryPanel && (
                            <div className="story-panel">
                                <h3 className="panel-title">Story</h3>
                                {storyScene.currentSceneTitle && (
                                    <div className="story-scene">
                                        <h4 className="scene-title">{storyScene.currentSceneTitle}</h4>
                                        {storyScene.currentSceneDescription && (
                                            <p className="scene-description">{storyScene.currentSceneDescription}</p>
                                        )}
                                    </div>
                                )}
                                {storyScene.quests.length > 0 && (
                                    <div className="quests-list">
                                        <h4 className="panel-subtitle">Quests</h4>
                                        {storyScene.quests.map((q) => (
                                            <div key={q.questId} className="quest-item">
                                                <div className="quest-header">
                                                    <span className="quest-title">{q.title}</span>
                                                    <span className={clsx("quest-status", q.status)}>{q.status}</span>
                                                </div>
                                                <p className="quest-description">{q.description}</p>
                                                <div className="quest-progress-bar">
                                                    <div className="quest-progress-fill" style={{ width: `${q.progress}%` }} />
                                                </div>
                                                {q.objectives.length > 0 && (
                                                    <div className="objectives-list">
                                                        {q.objectives.map((o) => (
                                                            <div key={o.objectiveId} className="objective-item">
                                                                <span className={clsx("objective-status", o.status)}>●</span>
                                                                <span className="objective-text">{o.description}</span>
                                                                <span className="objective-progress">{o.progress}%</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {storyScene.storyProgress && (
                                    <div className="story-progress">
                                        <h4 className="panel-subtitle">Progress</h4>
                                        <div className="progress-meta">
                                            <span>Chapter: {(storyScene.storyProgress as any).chapterNumber ?? "—"} of {(storyScene.storyProgress as any).chapterCount ?? "—"}</span>
                                            <span>Chapters done: {(storyScene.storyProgress as any).chaptersDone ?? 0}</span>
                                        </div>
                                    </div>
                                )}
                                {storyScene.choices.length > 0 && (
                                    <div className="choices-list">
                                        <h4 className="panel-subtitle">Choices</h4>
                                        {storyScene.choices.map((c) => (
                                            <button
                                                key={c.choiceId}
                                                className="choice-btn"
                                                onClick={() => handleChoice(c.choiceId, c.targetSceneId)}
                                            >
                                                {c.text}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {storyScene.choices.length === 0 && storyScene.quests.length === 0 && !storyScene.currentSceneTitle && (
                                    <p className="panel-empty">No active story. Start one to see scenes and choices here.</p>
                                )}
                            </div>
                        )}
                        {showWorldPanel && (
                            <div className="world-panel">
                                <h3 className="panel-title">World</h3>
                                {worldContext.currentLocation && (
                                    <div className="world-item">
                                        <span className="world-label">Location</span>
                                        <span className="world-value">{worldContext.currentLocation}</span>
                                    </div>
                                )}
                                {worldContext.timeOfDay && (
                                    <div className="world-item">
                                        <span className="world-label">Time</span>
                                        <span className="world-value">{worldContext.timeOfDay}</span>
                                    </div>
                                )}
                                {worldContext.weather && (
                                    <div className="world-item">
                                        <span className="world-label">Weather</span>
                                        <span className="world-value">{worldContext.weather}</span>
                                    </div>
                                )}
                                {worldContext.environment && (
                                    <div className="world-item">
                                        <span className="world-label">Environment</span>
                                        <span className="world-value">{worldContext.environment}</span>
                                    </div>
                                )}
                                {worldContext.participatingCharacters.length > 0 && (
                                    <div className="participants-list">
                                        <h4 className="panel-subtitle">Present</h4>
                                        {worldContext.participatingCharacters.map((c) => (
                                            <div key={c.characterId} className="participant-item">
                                                <div className="participant-avatar">
                                                    {c.avatarUri ? (
                                                        <img src={c.avatarUri} alt={c.name} />
                                                    ) : (
                                                        <span>{c.name.charAt(0).toUpperCase()}</span>
                                                    )}
                                                </div>
                                                <div className="participant-info">
                                                    <span className="participant-name">{c.name}</span>
                                                    <span className="participant-status">{c.status}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {!worldContext.currentLocation && worldContext.participatingCharacters.length === 0 && (
                                    <p className="panel-empty">World context will appear here as the story unfolds.</p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className="chat-main">
                    <div className="chat-messages" ref={chatContainerRef}>
                    {messages.length === 0 && !isLoading && !isStreaming && (
                        <div className="chat-empty">
                            <div className="chat-empty-icon">💬</div>
                            <p>{shell.startWith(characterName || shell.panel.unknown)}</p>
                        </div>
                    )}
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={clsx("chat-message", msg.role, {
                                streaming: msg.id === streamingMessageId,
                                error: msg.isError,
                                regenerating: msg.isRegenerating,
                            })}
                        >
                            <div className="message-content">
                                {msg.role === "assistant" && (
                                    <div className="message-avatar">
                                        {avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId) ? (
                                            <img src={avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId)} alt={characterName || ""} />
                                        ) : (
                                            <span>{(characterName || "?").charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                )}
                                <div className="message-bubble">
                                    {/* dir="auto": the bubble takes the direction of its own
                                        first letter, so Arabic sits right and English stays
                                        left in the same thread. */}
                                    <div className="message-text" dir="auto">
                                        {parseMessageSegments(msg.content).map((seg, i) =>
                                            seg.type === "action" ? (
                                                <span key={i} className="message-action">{seg.content}</span>
                                            ) : (
                                                <span key={i}>{seg.content}</span>
                                            )
                                        )}
                                    </div>
                                    {msg.images && msg.images.length > 0 && (
                                        <div className="message-images">
                                            {msg.images.map((img, idx) => (
                                                <img
                                                    key={idx}
                                                    src={img.uri}
                                                    alt=""
                                                    className="message-image"
                                                    onClick={() => window.open(img.uri, "_blank")}
                                                />
                                            ))}
                                        </div>
                                    )}
                                    <div className="message-meta">
                                        <span className="message-time">
                                            {new Date(msg.timestamp).toLocaleTimeString(lang === "ar" ? "ar-EG" : [], { hour: "2-digit", minute: "2-digit" })}
                                        </span>
                                        {msg.role === "assistant" && (
                                            <button
                                                className="message-speak"
                                                onClick={() => void handleSpeak(msg.content)}
                                                title="Hear this reply"
                                                aria-label="Hear this reply"
                                                type="button"
                                            >
                                                <span className="material-symbols-outlined" aria-hidden="true">
                                                    {isSpeaking ? "graphic_eq" : "volume_up"}
                                                </span>
                                                <span className="message-speak-label">Hear it</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {msg.role === "user" && (
                                    <div className="message-avatar user">
                                        <span>U</span>
                                    </div>
                                )}
                            </div>
                            <div className={clsx("message-actions", { visible: showActions === msg.id })}>
                                <button
                                    className={clsx("action-btn", { copied: copiedId === msg.id })}
                                    onClick={() => handleCopy(msg.id, msg.content)}
                                    title={copiedId === msg.id ? "Copied!" : "Copy"}
                                >
                                    <span className="material-symbols-outlined" aria-hidden="true">
                                        {copiedId === msg.id ? "check" : "content_copy"}
                                    </span>
                                </button>
                                {msg.role === "assistant" && (
                                    <>
                                        <button
                                            className="action-btn"
                                            onClick={() => handleSpeak(msg.content)}
                                            disabled={isSpeaking}
                                            title={isSpeaking ? "Speaking..." : "Speak"}
                                        >
                                            <span className="material-symbols-outlined" aria-hidden="true">
                                                {isSpeaking ? "graphic_eq" : "volume_up"}
                                            </span>
                                        </button>
                                        <button
                                            className="action-btn"
                                            onClick={() => handleRegenerate(msg.id)}
                                            disabled={msg.isRegenerating}
                                            title={msg.isRegenerating ? "Regenerating..." : "Regenerate"}
                                        >
                                            <span className={clsx("material-symbols-outlined", { spinning: msg.isRegenerating })} aria-hidden="true">
                                                refresh
                                            </span>
                                        </button>
                                    </>
                                )}
                                <button
                                    className={clsx("action-btn", { danger: confirmDeleteId === msg.id })}
                                    onClick={() => handleDelete(msg.id)}
                                    title={confirmDeleteId === msg.id ? "Click again to confirm" : "Delete"}
                                >
                                    <span className="material-symbols-outlined" aria-hidden="true">
                                        {confirmDeleteId === msg.id ? "delete_forever" : "delete"}
                                    </span>
                                </button>
                            </div>
                            <button
                                className="message-actions-toggle"
                                onClick={() => setShowActions(showActions === msg.id ? null : msg.id)}
                            >
                                ⋮
                            </button>
                        </div>
                    ))}
                    {showTypingIndicator && (
                        <div className="chat-message assistant">
                            <div className="message-content">
                                <div className="message-avatar">
                                    {avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId) ? (
                                        <img src={avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId)} alt={characterName || ""} />
                                    ) : (
                                        <span>{(characterName || "?").charAt(0).toUpperCase()}</span>
                                    )}
                                </div>
                                <div className="message-bubble streaming-bubble">
                                    <div className="typing-indicator">
                                        <span /><span /><span />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {error && (
                    <div className="chat-error-bar">
                        <span>{error}</span>
                        <button className="error-retry" onClick={handleRetry}>Retry</button>
                        <button className="error-dismiss" onClick={() => setError(null)}>×</button>
                    </div>
                )}

                {showImageInput && (
                    <div className="chat-image-input">
                        <input
                            type="text"
                            value={imagePrompt}
                            onChange={(e) => setImagePrompt(e.target.value)}
                            placeholder="Describe the image to generate..."
                            disabled={isGeneratingImage}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleGenerateImage();
                                if (e.key === "Escape") { setShowImageInput(false); setImagePrompt(""); }
                            }}
                        />
                        <button className="primary" onClick={handleGenerateImage} disabled={isGeneratingImage || !imagePrompt.trim()}>
                            {isGeneratingImage ? (
                                <span className="btn-loading">
                                    <span className="spinner" />
                                    Generating
                                </span>
                            ) : "Generate"}
                        </button>
                        <button className="secondary" onClick={() => { setShowImageInput(false); setImagePrompt(""); }} disabled={isGeneratingImage}>
                            Cancel
                        </button>
                    </div>
                )}

                <div className="chat-input-area">
                    <div className="chat-input-bar">
                        <button
                            className={clsx("input-action", { active: showImageInput, generating: isGeneratingImage })}
                            onClick={() => {
                                if (!isGeneratingImage) {
                                    setShowImageInput(!showImageInput);
                                    if (showImageInput) {
                                        setImagePrompt("");
                                    }
                                }
                            }}
                            title={isGeneratingImage ? "Generating image..." : "Generate image"}
                            disabled={isGeneratingImage}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">
                                {isGeneratingImage ? "hourglass_top" : "palette"}
                            </span>
                        </button>
                        <button
                            className={clsx("input-action", { speaking: isSpeaking })}
                            onClick={() => handleSpeak(input)}
                            title={isSpeaking ? "Speaking..." : "Voice input"}
                            disabled={isSpeaking || !input.trim()}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">
                                {isSpeaking ? "graphic_eq" : "mic"}
                            </span>
                        </button>
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={isStreaming ? shell.waiting : shell.messagePlaceholder}
                            disabled={isLoading || isStreaming || !conversationId}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                        />
                        {isStreaming ? (
                            <button className="stop-btn" onClick={handleStopStreaming} title="Stop">
                                <span className="material-symbols-outlined" aria-hidden="true">stop</span>
                            </button>
                        ) : (
                            <button
                                className="send-btn"
                                onClick={handleSend}
                                disabled={isLoading || !input.trim() || !conversationId}
                                aria-label="Send message"
                                title="Send"
                            >
                                <span className="material-symbols-outlined" aria-hidden="true">send</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
                <div className="chat-context-panel">
                        <div className="context-panel-header">
                            <h3>{shell.panel.character}</h3>
                        </div>
                        <div className="context-panel-body">
                            <div className="context-hero">
                                <div className="context-avatar">
                                    {avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId) ? (
                                        <img src={avatarFor(characterName || "?", characterAvatarUri || localAvatar, storeCharacterId)} alt={characterName || ""} />
                                    ) : (
                                        <span>{(characterName || "?").charAt(0).toUpperCase()}</span>
                                    )}
                                </div>
                                <h4 className="context-name">{characterName || shell.panel.unknown}</h4>
                                <span className="context-status">
                                    {isStreaming ? shell.typing : isSpeaking ? shell.speaking : shell.online}
                                </span>
                            </div>

                            <div className="context-section">
                                <h5 className="context-section-title">{shell.panel.currentScene}</h5>
                                {storyScene.currentSceneTitle ? (
                                    <div className="context-scene">
                                        <p className="context-scene-title">{storyScene.currentSceneTitle}</p>
                                        {storyScene.currentSceneDescription && (
                                            <p className="context-scene-desc">{storyScene.currentSceneDescription}</p>
                                        )}
                                    </div>
                                ) : (
                                    <p className="context-empty">{shell.panel.noScene}</p>
                                )}
                            </div>

                            <div className="context-section">
                                <h5 className="context-section-title">{shell.panel.location}</h5>
                                {worldContext.currentLocation ? (
                                    <p className="context-location">{worldContext.currentLocation}</p>
                                ) : (
                                    <p className="context-empty">{shell.panel.unknownLocation}</p>
                                )}
                            </div>

                            <div className="context-section">
                                <h5 className="context-section-title">{shell.panel.progress}</h5>
                                {storyScene.storyProgress && (
                                    <div className="context-progress">
                                        <div className="context-progress-row">
                                            <span>{shell.panel.chapter}</span>
                                            <span>
                                                {num((storyScene.storyProgress as any).chapterNumber ?? 0, lang)} {shell.panel.of}{" "}
                                                {num((storyScene.storyProgress as any).chapterCount ?? 0, lang)}
                                            </span>
                                        </div>
                                        <div className="context-progress-row">
                                            <span>{shell.panel.chaptersDone}</span>
                                            <span>{num((storyScene.storyProgress as any).chaptersDone ?? 0, lang)}</span>
                                        </div>
                                        <div className="context-progress-row">
                                            <span>{shell.panel.messages}</span>
                                            <span>{num((storyScene.storyProgress as any).turns ?? 0, lang)}</span>
                                        </div>
                                        <button className="context-story-link" onClick={() => navigate(`/story?characterId=${encodeURIComponent(storeCharacterId || "")}`)}>
                                            {shell.panel.openStory}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
            </div>
        </div>
    );
}
