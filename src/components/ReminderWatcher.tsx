import { useEffect } from "react";
import { readPersistedChat, useChatStore } from "../lib/state/ChatStore";
import { dueReminders, readReminderState, showBrowserNotification, waitedFor, writeReminderState } from "../lib/reminders";

/**
 * Looks for a message of theirs that has been waiting a day, and nudges once
 * about each one. Runs when the app opens and every few minutes after that.
 */
export default function ReminderWatcher() {
    useEffect(() => {
        const scan = () => {
            const chat = useChatStore.getState();
            const stored = readPersistedChat();
            const state = readReminderState();
            // The chat page is the only place that fills the live store, so the
            // conversation on disk is the honest source everywhere else.
            const due = dueReminders(
                {
                    characterId: chat.characterId ?? stored.characterId ?? null,
                    characterName: chat.characterName ?? stored.characterName ?? null,
                    messages: chat.messages.length ? chat.messages : stored.messages ?? [],
                },
                Date.now(),
                state.reminded
            );
            if (due.length === 0) return;
            const reminded = { ...state.reminded };
            for (const reminder of due) {
                const messageId = reminder.id.replace(/^reminder:/, "");
                reminded[messageId] = Date.now();
                showBrowserNotification(
                    `${reminder.characterName} is waiting for an answer`,
                    `${reminder.preview} — waiting ${waitedFor(reminder.waitingSince, Date.now())}`
                );
            }
            writeReminderState({ reminded, items: [...state.items, ...due] });
            window.dispatchEvent(new Event("noya-reminders-changed"));
        };

        scan();
        const timer = window.setInterval(scan, 5 * 60 * 1000);
        return () => window.clearInterval(timer);
    }, []);

    return null;
}
