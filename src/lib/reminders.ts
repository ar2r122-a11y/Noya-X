/**
 * "You have not answered them" reminders.
 *
 * There is no server and no push service, so the rule is worked out from the
 * conversation this device already holds: the last word was theirs, and it has
 * been sitting there for a day. Each unanswered message is remembered by its id
 * so the same nudge is never shown twice.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REMINDER_KEY = "nova-x-reminders-v1";

export interface ReminderMessage {
    id: string;
    role: string;
    content: string;
    timestamp: number;
}

export interface ReminderChat {
    characterId: string | null;
    characterName: string | null;
    messages: ReminderMessage[];
}

export interface Reminder {
    id: string;
    /** "waiting": their message sits unanswered. "message": she wrote first. */
    kind?: "waiting" | "message";
    characterId: string | null;
    characterName: string;
    preview: string;
    waitingSince: number;
}

function isFromCharacter(message: ReminderMessage): boolean {
    return message.role !== "user" && message.role !== "system";
}

/** The unanswered messages that are old enough to nudge about. */
export function dueReminders(chat: ReminderChat, now: number, alreadyReminded: Record<string, number> = {}): Reminder[] {
    const last = chat.messages[chat.messages.length - 1];
    if (!last) return [];
    if (!isFromCharacter(last)) return [];
    if (now - last.timestamp < DAY_MS) return [];
    if (alreadyReminded[last.id]) return [];
    return [
        {
            id: `reminder:${last.id}`,
            characterId: chat.characterId,
            characterName: chat.characterName || "They",
            preview: last.content.slice(0, 120),
            waitingSince: last.timestamp,
        },
    ];
}

/** "a day", "2 days" - how long the message has been waiting. */
export function waitedFor(waitingSince: number, now: number): string {
    const days = Math.floor((now - waitingSince) / DAY_MS);
    if (days <= 1) return "a day";
    return `${days} days`;
}

export function readReminderState(): { reminded: Record<string, number>; items: Reminder[] } {
    if (typeof window === "undefined") return { reminded: {}, items: [] };
    try {
        const raw = window.localStorage.getItem(REMINDER_KEY);
        if (!raw) return { reminded: {}, items: [] };
        const parsed = JSON.parse(raw) as { reminded?: Record<string, number>; items?: Reminder[] };
        return { reminded: parsed.reminded ?? {}, items: parsed.items ?? [] };
    } catch {
        return { reminded: {}, items: [] };
    }
}

export function writeReminderState(state: { reminded: Record<string, number>; items: Reminder[] }): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(REMINDER_KEY, JSON.stringify({ reminded: state.reminded, items: state.items.slice(-20) }));
    } catch {
        // quota or private mode: the nudge still shows this session
    }
}

/** A browser notification, when the person said yes to them. */
export function showBrowserNotification(title: string, body: string): boolean {
    if (typeof window === "undefined" || typeof Notification === "undefined") return false;
    if (Notification.permission !== "granted") return false;
    try {
        new Notification(title, { body, tag: "noya-x-reminder" });
        return true;
    } catch {
        return false;
    }
}
