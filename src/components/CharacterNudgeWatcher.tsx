import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { readPersistedChat, useChatStore } from "../lib/state/ChatStore";
import {
    buildNudgeRequest,
    cleanNudge,
    quietHours,
    readNudgeState,
    shouldNudge,
    writeNudgeState,
} from "../lib/characterNudge";
import { readReminderState, writeReminderState, type Reminder } from "../lib/reminders";
import { useAppStore } from "../lib/state/CharacterStore";

/**
 * Lets the character write first: one short message when the conversation has
 * been quiet for hours and the last word was hers. Nothing is sent while the
 * chat is open on screen, and never more than once a day.
 */
export default function CharacterNudgeWatcher() {
    const location = useLocation();
    const chatOpen = location.pathname.startsWith("/chat");

    useEffect(() => {
        if (chatOpen) return;
        let cancelled = false;

        const attempt = async () => {
            const chat = useChatStore.getState();
            const stored = readPersistedChat();
            const messages = chat.messages.length ? chat.messages : stored.messages ?? [];
            const characterId = chat.characterId ?? stored.characterId ?? null;
            const characterName = chat.characterName ?? stored.characterName ?? null;
            const debug = (reason: string) => {
                const previous = (window as unknown as { __noyaNudgeLast?: { reason?: string } }).__noyaNudgeLast;
                (window as unknown as { __noyaNudgeLast?: unknown }).__noyaNudgeLast = {
                    at: Date.now(),
                    reason,
                    previous: previous?.reason ?? null,
                };
            };
            if (!characterId || messages.length === 0) {
                debug("no-conversation");
                return;
            }

            const sentAt = readNudgeState();
            const now = Date.now();
            if (!shouldNudge({ characterId, characterName, messages }, now, sentAt)) {
                debug(`not-due:${characterId}:${messages.length}:${now - (messages[messages.length - 1]?.timestamp ?? now)}`);
                return;
            }

            const last = messages[messages.length - 1];
            const record = useAppStore.getState().characters.find((candidate) => candidate.id === characterId);
            const sheet = {
                description: record?.description,
                socialLife: record?.personality?.background,
                biography: undefined,
            };
            const request = buildNudgeRequest(characterName ?? "Them", sheet, messages, quietHours(last.timestamp, now));

            let text: string | null = null;
            try {
                const response = await fetch("/api/ai/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(request),
                });
                const raw = await response.text();
                if (response.ok) {
                    try {
                        const data = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
                        text = cleanNudge(data.choices?.[0]?.message?.content);
                        debug(`model:${String(data.choices?.[0]?.message?.content ?? "").slice(0, 80)}`);
                    } catch {
                        debug(`unparsable:${raw.slice(0, 120)}`);
                    }
                } else {
                    debug(`http-${response.status}:${raw.slice(0, 120)}`);
                }
            } catch {
                text = null;
            }
            if (!text || cancelled) {
                debug("model-empty");
                return;
            }

            const message = {
                id: `nudge-${now}`,
                conversationId: last.conversationId,
                sessionId: last.sessionId,
                authorId: last.authorId,
                role: "assistant",
                content: text,
                timestamp: now,
            };
            useChatStore.getState().addMessage(message);
            useChatStore.getState().setMessages([...messages, message]);

            const reminderState = readReminderState();
            const item: Reminder = {
                id: `message:${message.id}`,
                kind: "message",
                characterId,
                characterName: characterName ?? "They",
                preview: text,
                waitingSince: now,
            };
            writeReminderState({ reminded: reminderState.reminded, items: [...reminderState.items, item] });
            writeNudgeState({ ...sentAt, [characterId]: now });
            window.dispatchEvent(new Event("noya-reminders-changed"));
            debug("sent");
        };

        void attempt();
        const timer = window.setInterval(() => void attempt(), 10 * 60 * 1000);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [chatOpen]);

    return null;
}
