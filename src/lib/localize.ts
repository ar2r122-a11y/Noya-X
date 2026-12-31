import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAppLang } from "./shellStrings";

/**
 * The generated text — chapter titles, hooks, scene descriptions, the world's
 * name — is written in English on purpose, and English stays the source. When
 * someone reads the app in Arabic the same text should be Arabic too, so this
 * layer keeps an Arabic twin beside the English instead of on top of it:
 *
 *   • the English value in the store is never written to;
 *   • the Arabic lives in a cache keyed by the English text;
 *   • the cache is the user's account (D1, so a second device finds it) with
 *     localStorage as the fast copy in front of it;
 *   • text that is already Arabic, or that the person typed themselves, is
 *     handed back untouched.
 *
 * The story blueprint has authored Arabic in `seedStoryAr.ts`; anything else
 * (a character's own description, a place someone added) goes through the
 * translator once, then comes from the cache forever.
 */

const ARABIC = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;
const LOCAL_KEY = "noya-tr-ar";
const BATCH_DELAY_MS = 350;
const MAX_BATCH = 24;

const cache = new Map<string, string>();
const pending = new Set<string>();
const listeners = new Set<() => void>();

let version = 0;
let timer: number | null = null;
let hydrated = false;

/** FNV-1a, base36. Short, stable, and the same on every device. */
export function textKey(text: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
}

function notify() {
    version += 1;
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function worthTranslating(text: string): boolean {
    if (!text || text.trim().length < 3) return false;
    if (ARABIC.test(text)) return false;
    return LATIN.test(text);
}

function readLocal(): void {
    try {
        const raw = window.localStorage.getItem(LOCAL_KEY);
        if (!raw) return;
        const pairs = JSON.parse(raw) as Record<string, string>;
        for (const [key, value] of Object.entries(pairs)) {
            if (typeof value === "string" && value) cache.set(key, value);
        }
    } catch {
        // a broken cache is not worth a broken page
    }
}

function writeLocal(): void {
    try {
        const pairs: Record<string, string> = {};
        for (const [key, value] of cache) pairs[key] = value;
        window.localStorage.setItem(LOCAL_KEY, JSON.stringify(pairs));
    } catch {
        // storage full or blocked: the account copy still has it
    }
}

async function hydrateFromAccount(): Promise<void> {
    if (hydrated) return;
    hydrated = true;
    try {
        const response = await fetch("/api/translations?target=ar");
        if (!response.ok) return;
        const data = (await response.json()) as { pairs?: Record<string, string> };
        let changed = false;
        for (const [key, value] of Object.entries(data.pairs ?? {})) {
            if (typeof value === "string" && value && !cache.has(key)) {
                cache.set(key, value);
                changed = true;
            }
        }
        if (changed) {
            writeLocal();
            notify();
        }
    } catch {
        // offline or signed out: the local copy still answers
    }
}

async function flush(): Promise<void> {
    timer = null;
    const batch = [...pending].slice(0, MAX_BATCH);
    if (!batch.length) return;
    for (const text of batch) pending.delete(text);

    let pairs: Record<string, string> = {};
    try {
        const response = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ texts: batch, target: "ar" }),
        });
        if (response.ok) {
            const data = (await response.json()) as { pairs?: Record<string, string> };
            pairs = data.pairs ?? {};
        }
    } catch {
        // no translation this time; the English stays on screen
    }

    const saved: Record<string, string> = {};
    for (const text of batch) {
        const translated = pairs[text];
        if (!translated || !ARABIC.test(translated)) continue;
        const key = textKey(text);
        cache.set(key, translated);
        saved[key] = translated;
    }

    if (Object.keys(saved).length) {
        writeLocal();
        notify();
        void fetch("/api/translations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ target: "ar", pairs: saved }),
        }).catch(() => undefined);
    }

    if (pending.size) timer = window.setTimeout(() => void flush(), BATCH_DELAY_MS);
}

function queue(text: string): void {
    if (!worthTranslating(text) || cache.has(textKey(text))) return;
    pending.add(text);
    if (timer === null) timer = window.setTimeout(() => void flush(), BATCH_DELAY_MS);
}

/**
 * Returns the text in the language the page is being read in. English comes back
 * unchanged; Arabic comes from the authored blueprint, the cache, or — the first
 * time a string is seen — the English itself while the translation is on its way.
 */
export function useLocalizedText(): (text?: string | null) => string {
    const lang = useAppLang();
    useSyncExternalStore(subscribe, () => version, () => version);

    useEffect(() => {
        if (lang !== "ar") return;
        readLocal();
        void hydrateFromAccount();
    }, [lang]);

    return useCallback(
        (text?: string | null) => {
            const value = (text ?? "").trim();
            if (!value) return "";
            if (lang !== "ar") return value;
            if (!worthTranslating(value)) return value;
            const hit = cache.get(textKey(value));
            if (hit) return hit;
            queue(value);
            return value;
        },
        [lang]
    );
}

// read the fast copy as soon as the module loads, so the first paint is Arabic
if (typeof window !== "undefined") readLocal();

/**
 * `.gen-text` pins a line to LTR so an English sentence inside an Arabic page
 * keeps its punctuation in the right place. Arabic text must not carry it, or
 * the line is dragged back to the left.
 */
export function genClass(text: string | null | undefined): string {
    return ARABIC.test(text ?? "") ? "" : "gen-text";
}
