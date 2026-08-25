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
