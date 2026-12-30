/**
 * The character profile page, in both languages.
 *
 * The page shows values that were picked from lists at creation (origin,
 * art style, expression). Those are stored as ids - "mediterranean",
 * "realistic", "warm" - and an id is not something a person should ever read
 * on screen, so the labels come from the same dictionaries the create flow
 * uses.
 */
import { CREATE_STRINGS, num, type Lang } from "./createStrings";

export interface ProfileStrings {
    back: string;
    gallery: string;
    startChat: string;
    notFound: string;
    goHome: string;
    age: string;
    gender: string;
    role: string;
    origin: string;
    language: string;
    personality: string;
    relationship: string;
    sheetTitle: (name: string) => string;
    sheetBody: (name: string) => string;
    edit: string;
    descriptionLabel: string;
    socialLabel: string;
    backstoryLabel: string;
    openingLabel: string;
    save: string;
    saving: string;
    close: string;
    addFavorite: string;
    removeFavorite: string;
    playVoice: string;
}

export const PROFILE_STRINGS: Record<Lang, ProfileStrings> = {
    en: {
        back: "Back",
        gallery: "Gallery",
        startChat: "Start Chat",
        notFound: "Character not found.",
        goHome: "Go Home",
        age: "Age",
        gender: "Gender",
        role: "Role",
        origin: "Origin",
        language: "Language",
        personality: "Personality",
        relationship: "Relationship",
        sheetTitle: (name) => `What the chat knows about ${name}`,
        sheetBody: (name) =>
            `The description, the life around other people, the backstory and the first line. Editing them changes how ${name} talks from the next message.`,
        edit: "Edit",
        descriptionLabel: "Detailed description",
        socialLabel: "Social life",
        backstoryLabel: "Backstory",
        openingLabel: "Opening message",
        save: "Save",
        saving: "Saving…",
        close: "Close",
        addFavorite: "Add to favorites",
        removeFavorite: "Remove from favorites",
        playVoice: "Play voice",
    },
    ar: {
        back: "رجوع",
        gallery: "المعرض",
        startChat: "ابدأ الشات",
        notFound: "الشخصية مش موجودة.",
        goHome: "الرئيسية",
        age: "العمر",
        gender: "النوع",
        role: "الدور",
        origin: "الأصل",
        language: "اللغة",
        personality: "الشخصية",
        relationship: "العلاقة",
        sheetTitle: (name) => `اللي الشات يعرفه عن ${name}`,
        sheetBody: (name) => `الوصف، حياتها مع الناس، حكايتها، وأول جملة. تعديلهم بيغيّر طريقة كلام ${name} من الرسالة الجاية.`,
        edit: "تعديل",
        descriptionLabel: "وصف تفصيلي",
        socialLabel: "حياتها الاجتماعية",
        backstoryLabel: "حكايتها",
        openingLabel: "أول رسالة منها",
        save: "حفظ",
        saving: "بنحفظ…",
        close: "إغلاق",
        addFavorite: "أضف للمفضلة",
        removeFavorite: "شيل من المفضلة",
        playVoice: "شغّل الصوت",
    },
};

/**
 * Turns a stored id into a word: "mediterranean" is a value in the database,
 * «متوسطي» is what a person reads.
 */
export function valueLabel(lang: Lang, list: "origin" | "style" | "look" | "hair" | "hairColor" | "age" | "voice" | "background" | "trait" | "interests", id: string): string {
    const copy = CREATE_STRINGS[lang].options[list]?.[id];
    if (copy) return copy.label;
    const english = CREATE_STRINGS.en.options[list]?.[id];
    if (english) return CREATE_STRINGS[lang].options[list]?.[id]?.label ?? english.label;
    return id;
}

export { num };
