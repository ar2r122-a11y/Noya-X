import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Which provider answers for each job, chosen inside the chat and remembered
 * per character. Empty means "let the server pick its default order".
 */
export interface ProviderChoice {
    chat: string;
    image: string;
    voice: string;
}

export const PROVIDER_OPTIONS = {
    chat: [
        { value: "", label: "Auto (Malibu → Eroq → Google)" },
        { value: "malibu", label: "Malibu" },
        { value: "eroq", label: "Eroq" },
        { value: "google", label: "Google" },
    ],
    image: [
        { value: "", label: "Auto (Cloudflare → Eroq → Google → Pollinations)" },
        { value: "cloudflare", label: "Cloudflare" },
        { value: "eroq", label: "Eroq" },
        { value: "google", label: "Google" },
        { value: "pollinations", label: "Pollinations" },
    ],
    voice: [
        { value: "", label: "Auto (Fish → Eroq)" },
        { value: "fish", label: "Fish Audio" },
        { value: "eroq", label: "Eroq" },
    ],
} as const;

const EMPTY: ProviderChoice = { chat: "", image: "", voice: "" };

interface PreferencesState {
    byCharacter: Record<string, ProviderChoice>;
    getChoice: (characterId: string) => ProviderChoice;
    setChoice: (characterId: string, patch: Partial<ProviderChoice>) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
    persist(
        (set, get) => ({
            byCharacter: {},
            getChoice: (characterId) => get().byCharacter[characterId] ?? EMPTY,
            setChoice: (characterId, patch) =>
                set((state) => {
                    // The chat request is built inside the engine, so the choice
                    // travels as a cookie the route reads instead of a body field.
                    if (typeof document !== "undefined" && patch.chat !== undefined) {
                        document.cookie = `nova-chat-provider=${patch.chat}; path=/; max-age=31536000; SameSite=Lax`;
                    }
                    return ({
                    byCharacter: {
                        ...state.byCharacter,
                        [characterId]: { ...(state.byCharacter[characterId] ?? EMPTY), ...patch },
                    },
                    });
                }),
        }),
        { name: "nova-x-providers" }
    )
);
