export interface MessageSegment {
    readonly type: "action" | "dialogue";
    readonly content: string;
}

export function parseMessageSegments(text: string | null | undefined): readonly MessageSegment[] {
    if (!text) return [];
    const segments: MessageSegment[] = [];
    let remaining = text;

    while (remaining.length > 0) {
        const startIdx = remaining.indexOf("*");
        if (startIdx === -1) {
            segments.push({ type: "dialogue", content: remaining });
            break;
        }

        if (startIdx > 0) {
            segments.push({ type: "dialogue", content: remaining.slice(0, startIdx) });
        }

        const afterStart = remaining.slice(startIdx + 1);
        const endIdx = afterStart.indexOf("*");

        if (endIdx === -1) {
            segments.push({ type: "dialogue", content: remaining.slice(startIdx) });
            break;
        }

        segments.push({ type: "action", content: afterStart.slice(0, endIdx) });
        remaining = afterStart.slice(endIdx + 1);
    }

    return segments;
}

/**
 * One split for everything downstream: `spoken` is what a person says and what
 * text-to-speech reads, `stage` is the direction between asterisks (*leans in*)
 * which is shown differently, never spoken, and sent to the voice engine as
 * guidance for tone and pace.
 */
export interface MessageSplit {
    spoken: string;
    stage: string;
    hasStage: boolean;
}

export function splitMessage(text: string | null | undefined): MessageSplit {
    const segments = parseMessageSegments(text);
    const spoken = segments
        .filter((segment) => segment.type === "dialogue")
        .map((segment) => segment.content)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    const stage = segments
        .filter((segment) => segment.type === "action")
        .map((segment) => segment.content)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    return { spoken, stage, hasStage: stage.length > 0 };
}
