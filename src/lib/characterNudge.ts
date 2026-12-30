/**
 * A message the character sends on its own.
 *
 * She writes first when the conversation has been quiet for a while and the
 * last word was hers - never as an answer to something the user asked and is
 * still waiting on. One message a day per character, and nothing at all while
 * the chat is open on screen.
 */

export const NUDGE_AFTER_MS = 8 * 60 * 60 * 1000;
export const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const NUDGE_KEY = "nova-x-nudges-v1";

export interface NudgeChat {
    characterId: string | null;
    characterName: string | null;
    messages: Array<{ id: string; role: string; content: string; timestamp: number }>;
}

function fromCharacter(role: string): boolean {
    return role !== "user" && role !== "system";
}

/** Whether she should speak first right now. */
export function shouldNudge(chat: NudgeChat, now: number, sentAt: Record<string, number> = {}): boolean {
    const last = chat.messages[chat.messages.length - 1];
    if (!last || !chat.characterId) return false;
    if (!fromCharacter(last.role)) return false;
    if (now - last.timestamp < NUDGE_AFTER_MS) return false;
    const lastSent = sentAt[chat.characterId] ?? 0;
    return now - lastSent >= NUDGE_COOLDOWN_MS;
}

/** How long the quiet has been, in whole hours. */
export function quietHours(waitingSince: number, now: number): number {
    return Math.max(1, Math.floor((now - waitingSince) / (60 * 60 * 1000)));
}

/**
 * The request body for /api/ai/chat: the last few turns for context, then the
 * instruction. Nothing about the user's account leaves this device.
 */
export function buildNudgeRequest(
    characterName: string,
    sheet: { description?: string; socialLife?: string; biography?: string },
    messages: Array<{ role: string; content: string }>,
    hours: number
): { messages: Array<{ role: string; content: string }> } {
    const sheetLines = [sheet.description, sheet.socialLife, sheet.biography].filter(Boolean).join(" ");
    const system = [
        `You are ${characterName}.`,
        sheetLines ? `Who you are: ${sheetLines}` : "",
        `It has been about ${hours} hours since you last spoke and they have not answered.`,
        "Write the one short message you would send now, on your own, without being asked.",
        "One or two sentences. Same language and voice you were already using. No emoji, no asterisks, no stage directions, no quotation marks, no explanation. The message itself only.",
    ]
        .filter(Boolean)
        .join(" ");
    const recent = messages.slice(-6).map((message) => ({
        role: fromCharacter(message.role) ? "assistant" : "user",
        content: message.content,
    }));
    return { messages: [{ role: "system", content: system }, ...recent] };
}

/** The model's answer, or null when there is nothing worth sending. */
export function cleanNudge(raw: string | undefined | null): string | null {
    if (!raw) return null;
    let text = raw.trim();
    // The free model likes stage directions ("*I lean in closer*"); drop them.
    text = text.replace(/\*[^*]*\*/g, " ").replace(/\s+/g, " ").trim();
    text = text.replace(/^["'«»“”]+|["'«»“”]+$/g, "").trim();
    if (!text) return null;
    if (/^(as an ai|i'?m sorry,? but|i cannot|i can't assist|sorry,? i)/i.test(text)) return null;
    // A model that answers "Huda: ..." is formatting, not speaking.
    if (/^[\p{L}]{2,20}\s*:/u.test(text)) return null;
    if (text.length > 400) text = `${text.slice(0, 400).trim()}…`;
    return text;
}

export function readNudgeState(): Record<string, number> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(NUDGE_KEY);
        return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
        return {};
    }
}

export function writeNudgeState(state: Record<string, number>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(NUDGE_KEY, JSON.stringify(state));
    } catch {
        // private mode: she simply will not write first this session
    }
}
