/**
 * Image intent for chat messages.
 *
 * The conversation provider in this build is an echo, so there is no model to
 * ask "did they want a picture?". Until a real chat model is wired, this list
 * of patterns decides it. Replace `detectImageIntent` with a model call and the
 * rest of the chat flow keeps working.
 */

export const IMAGE_INTENT_PATTERNS: RegExp[] = [
    /صورتك/,
    /صورتك\s*$/,
    /صوره\s*(لى|لي|ليا|لينا)?/,
    /صورة\s*(لى|لي|ليا|لينا)?/,
    /ابعتي(لي|لى|ليا)?\s*(صورة|صوره)/,
    /ابعت\s*(صورة|صوره)/,
    /وريني\s*(صورة|صوره|شكلك)/,
    /شكلك\s*(ايه|إيه)/,
    /ارسم(لي|لى)?/,
    /\bselfie\b/i,
    /\byour (photo|picture|selfie)\b/i,
    /\bsend (me )?(a )?(photo|picture|pic|selfie)\b/i,
    /\bshow me (yourself|your face)\b/i,
];

export function detectImageIntent(text: string): boolean {
    const value = text.trim();
    if (!value) return false;
    return IMAGE_INTENT_PATTERNS.some((pattern) => pattern.test(value));
}
