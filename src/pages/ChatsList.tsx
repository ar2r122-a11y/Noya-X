import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useChatStore } from "../lib/state/ChatStore";
import { useAppStore } from "../lib/state/CharacterStore";
import clsx from "clsx";
import { useAppLang } from "../lib/shellStrings";

interface ChatListItem {
    id: string;
    characterId: string;
    characterName: string;
    characterAvatarUri: string | null;
    lastMessagePreview: string;
    lastMessageTime: number;
    isActive: boolean;
}

export default function ChatsList() {
    const lang = useAppLang();
    const copy = lang === "ar"
        ? { title: "المحادثات", loading: "بنحمّل المحادثات…", empty: "لسه مفيش محادثات", emptyBody: "ابدأ كلام مع حد وشوف محادثاتك هنا.", now: "دلوقتي", chat: "محادثة" }
        : { title: "Chats", loading: "Loading conversations…", empty: "No conversations yet", emptyBody: "Start chatting with a companion to see your conversations here.", now: "Just now", chat: "Chat" };
    const navigate = useNavigate();
    const activeConversationId = useChatStore((s) => s.conversationId);
    const activeCharacterId = useChatStore((s) => s.characterId);
    const activeCharacterName = useChatStore((s) => s.characterName);
    const activeCharacterAvatarUri = useChatStore((s) => s.characterAvatarUri);
    const activeMessages = useChatStore((s) => s.messages);

    const characters = useAppStore((s) => s.characters);
    const recentCharacterIds = useAppStore((s) => s.recentCharacterIds);
    const lastVisitedAt = useAppStore((s) => s.lastVisitedAt);
    const addRecentCharacter = useAppStore((s) => s.addRecentCharacter);

    const [chats, setChats] = useState<ChatListItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        setError(null);

        function buildItems(): ChatListItem[] {
            const items: ChatListItem[] = [];

            if (activeConversationId && activeCharacterId) {
                const lastMessage = activeMessages.length > 0
                    ? activeMessages[activeMessages.length - 1]
                    : null;

                items.push({
                    id: activeConversationId,
                    characterId: activeCharacterId,
                    characterName: activeCharacterName || "Unknown",
                    characterAvatarUri: activeCharacterAvatarUri,
                    lastMessagePreview: lastMessage
                        ? lastMessage.content.length > 120
                            ? lastMessage.content.slice(0, 120) + "…"
                            : lastMessage.content
                        : "No messages yet",
                    lastMessageTime: lastMessage?.timestamp || Date.now(),
                    isActive: true,
                });
            }

            const recentChars = recentCharacterIds
                .map((id) => characters.find((c) => c.id === id))
                .filter((c): c is NonNullable<typeof c> => c != null)
                .sort((a, b) => (lastVisitedAt[b.id] || 0) - (lastVisitedAt[a.id] || 0));

            for (const character of recentChars) {
                if (character.id === activeCharacterId) continue;
                items.push({
                    id: `recent-${character.id}`,
                    characterId: character.id,
                    characterName: character.name,
                    characterAvatarUri: character.avatarImageId,
                    lastMessagePreview: lang === "ar" ? "ابدأ كلام" : "Start a conversation",
                    lastMessageTime: lastVisitedAt[character.id] || character.createdAt || Date.now(),
                    isActive: false,
                });
            }

            return items;
        }

        async function loadChats() {
            try {
                const items = buildItems();
                if (!cancelled) {
                    setChats(items);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : "Failed to load chats");
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        loadChats();

        return () => {
            cancelled = true;
        };
    }, [activeConversationId, activeCharacterId, activeCharacterName, activeCharacterAvatarUri, activeMessages, recentCharacterIds, characters, lastVisitedAt, addRecentCharacter]);

    const handleResume = (characterId: string) => {
        addRecentCharacter(characterId);
        navigate(`/chat?characterId=${characterId}`);
    };

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return lang === "ar" ? "دلوقتي" : "Just now";
        const ar = lang === "ar";
        if (diffMins < 60) return ar ? `من ${diffMins} د` : `${diffMins}m ago`;
        if (diffHours < 24) return ar ? `من ${diffHours} س` : `${diffHours}h ago`;
        if (diffDays < 7) return ar ? `من ${diffDays} يوم` : `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    const isEmpty = !isLoading && chats.length === 0;

    return (
        <div className="page" dir={lang === "ar" ? "rtl" : "ltr"}>
            <nav className="navbar">
                <button className="secondary" onClick={() => navigate("/home")}>
                    {lang === "ar" ? "→" : "←"} {lang === "ar" ? "الرئيسية" : "Home"}
                </button>
                <h1>{copy.title}</h1>
            </nav>

            <div className="content">
                {error && chats.length === 0 && (
                    <div className="error-state">
                        <span className="error-icon" aria-hidden="true">⚠️</span>
                        <p className="error-message">{error}</p>
                        <button className="primary" onClick={() => window.location.reload()}>
                            Retry
                        </button>
                    </div>
                )}

                {isLoading && (
                    <div className="loading-state">
                        <div className="spinner" />
                        <p>{copy.loading}</p>
                    </div>
                )}

                {isEmpty && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">💬</div>
                        <h2>{copy.empty}</h2>
                        <p>{copy.emptyBody}</p>
                        <button className="primary" onClick={() => navigate("/home")}>
                            Discover Companions
                        </button>
                    </div>
                )}

                {!isLoading && chats.length > 0 && (
                    <div className="chats-list">
                        {chats.map((chat) => (
                            <div
                                key={chat.id}
                                className={clsx("chat-list-item", { active: chat.isActive })}
                            >
                                <div className="chat-list-avatar">
                                    {chat.characterAvatarUri ? (
                                        <img src={chat.characterAvatarUri} alt={chat.characterName} />
                                    ) : (
                                        <div className="avatar-fallback">
                                            <span className="avatar-fallback-icon" aria-hidden="true">✦</span>
                                            <span className="avatar-fallback-initial">
                                                {chat.characterName.charAt(0).toUpperCase()}
                                            </span>
                                        </div>
                                    )}
                                    {chat.isActive && <span className="active-indicator" aria-hidden="true" />}
                                </div>

                                <div className="chat-list-info">
                                    <div className="chat-list-header">
                                        <span className="chat-list-name">{chat.characterName}</span>
                                        <span className="chat-list-time">{formatTime(chat.lastMessageTime)}</span>
                                    </div>
                                    <p className="chat-list-preview">{chat.lastMessagePreview}</p>
                                </div>

                                <button
                                    className={clsx("chat-list-action", { primary: chat.isActive })}
                                    onClick={() => handleResume(chat.characterId)}
                                >
                                    {chat.isActive ? (lang === "ar" ? "كمّل" : "Resume") : copy.chat}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
