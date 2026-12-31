/**
 * Every word on the design page, in both languages.
 *
 * English is the default; Arabic is a full variant, not a translated label
 * dropped into an English layout - the whole page flips with `dir`.
 */

export type Lang = "en" | "ar";

export interface DesignStrings {
    search: string;
    notifications: string;
    account: string;
    menu: string;
    close: string;
    waiting: string;
    continueChat: string;
    characters: string;
    stories: string;
    conversations: string;
    all: string;
    yourCharacters: string;
    suggested: string;
    newStories: string;
    badgeForYou: string;
    badgeNew: string;
    newCharacter: string;
    groups: { characters: string; discover: string; settings: string };
    items: {
        chats: string;
        characters: string;
        stories: string;
        favorites: string;
        discoverCharacters: string;
        gallery: string;
        world: string;
        account: string;
        settings: string;
    };
    storyOne: { tag: string; title: string; line: string };
    storyTwo: { tag: string; title: string; line: string };
    /** Seed characters: ours, not the user's, so they are written twice. */
    seed: Record<string, string>;
    castNames: Record<string, string>;
    heroFallback: string;
    nothingWaiting: string;
    emptyCharacters: string;
    startCharacter: string;
    storiesCount: (n: number) => string;
    suggestedNames: string[];
    countSeparator: string;
}

export const STRINGS: Record<Lang, DesignStrings> = {
    en: {
        search: "Search",
        notifications: "Notifications",
        account: "Account",
        menu: "Menu",
        close: "Close",
        waiting: "Waiting a day",
        continueChat: "Continue the chat",
        characters: "characters",
        stories: "stories",
        conversations: "conversation waiting",
        all: "All",
        yourCharacters: "Your characters",
        suggested: "Suggested for you",
        newStories: "New stories",
        badgeForYou: "For You",
        badgeNew: "New",
        newCharacter: "New character",
        groups: { characters: "Characters", discover: "Discover", settings: "Settings" },
        items: {
            chats: "Chats",
            characters: "Characters",
            stories: "My stories",
            favorites: "Favorites",
            discoverCharacters: "Discover characters",
            gallery: "Gallery",
            world: "World",
            account: "Account",
            settings: "Settings",
        },
        storyOne: { tag: "Chapter 3", title: "Neon City", line: "A fire in the archive, and a promise still kept." },
        storyTwo: { tag: "New", title: "The Long Night", line: "One night that changes everything between you." },
        heroFallback: "No conversation is waiting. Pick a face and say hello.",
        castNames: { Huda: "Huda", Layla: "Layla", Farida: "Farida" },
        nothingWaiting: "no conversation waiting",
        emptyCharacters: "Make your first character",
        startCharacter: "Make a character",
        suggestedNames: ["Salma", "Omar", "Noura"],
        storiesCount: (n) => `${n} stories`,
        seed: {
            Huda: "Slow, and she notices what you leave out.",
            Youssef: "Answers in one line that ends the doubt.",
            Farida: "Laughs out loud, then goes quiet.",
            Amine: "Asks questions that have no answer.",
        },
        countSeparator: " · ",
    },
    ar: {
        search: "بحث",
        notifications: "الإشعارات",
        account: "الحساب",
        menu: "القائمة",
        close: "إغلاق",
        waiting: "مستنية من يوم",
        continueChat: "كمّل الكلام",
        characters: "شخصيات",
        stories: "قصص",
        conversations: "محادثة واحدة مستنية",
        all: "الكل",
        yourCharacters: "شخصياتك",
        suggested: "مقترحة لك",
        newStories: "قصص جديدة",
        badgeForYou: "لك",
        badgeNew: "جديد",
        newCharacter: "شخصية جديدة",
        groups: { characters: "شخصياتي", discover: "اكتشف", settings: "إعدادات" },
        items: {
            chats: "المحادثات",
            characters: "الشخصيات",
            stories: "قصصي",
            favorites: "المفضلة",
            discoverCharacters: "اكتشف شخصيات",
            gallery: "معرض الصور",
            world: "العالم",
            account: "الحساب",
            settings: "الإعدادات",
        },
        storyOne: { tag: "الفصل ٣", title: "مدينة النيون", line: "حريقة في الأرشيف، ووعد لسه محدش خلفه." },
        storyTwo: { tag: "جديد", title: "الليلة الطويلة", line: "ليلة واحدة تغيّر كل حاجة بينكم." },
        heroFallback: "مفيش محادثة مستنية. اختار وش وقول أهلاً.",
        castNames: { Huda: "هدى", Layla: "ليلى", Farida: "فريدة" },
        nothingWaiting: "مفيش محادثة مستنية",
        emptyCharacters: "اعمل أول شخصية",
        startCharacter: "اعمل شخصية",
        suggestedNames: ["سلمى", "عمر", "نورا"],
        storiesCount: (n) => `${num(n, "ar")} قصص`,
        seed: {
            Huda: "بتتكلم ببطء، وبتاخد بالها من الحاجة اللي مقلتهاش.",
            Youssef: "بيردّ بجملة واحدة تقطع الشك.",
            Farida: "بتضحك بصوت عالي، وبعدها تسكت.",
            Amine: "بيحب يسأل أسئلة مالهاش إجابة.",
        },
        countSeparator: " · ",
    },
};

/** Digits follow the language: ٤ in Arabic, 4 in English. */
export function num(value: number, lang: Lang): string {
    if (lang !== "ar") return String(value);
    return String(value).replace(/[0-9]/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
}

export function langFrom(search: string): Lang {
    const value = new URLSearchParams(search).get("lang");
    return value === "ar" ? "ar" : "en";
}

export function dirFor(lang: Lang): "ltr" | "rtl" {
    return lang === "ar" ? "rtl" : "ltr";
}
