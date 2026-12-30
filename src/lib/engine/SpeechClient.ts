import { splitMessage } from "../presentation/parseMessageSegments";

/**
 * Plays a character reply in the browser. Only the spoken part is sent; the
 * stage direction travels as voice direction, so it steers tone without being
 * read out loud. The provider key lives in the route, never here.
 */

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
}

export async function speakReply(raw: string, voice?: string, voiceStyle?: string): Promise<boolean> {
    const { spoken, stage } = splitMessage(raw);
    if (!spoken) return false;

    stopSpeaking();
    const response = await fetch("/api/ai/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: spoken, direction: stage || undefined, voice, voiceStyle }),
    });
    if (!response.ok) return false;

    const blob = await response.blob();
    if (!blob.size) return false;
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
    return true;
}
