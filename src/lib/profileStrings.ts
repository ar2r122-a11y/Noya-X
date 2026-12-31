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
    bondStrength: string;
    bondLine: (name: string) => string;
    mood: string;
    moodLine: (name: string, mood: string) => string;
    happy: string;
    content: string;
    excited: string;
    calm: string;
    memories: string;
    gallerySection: string;
    noImages: string;
    setAvatar: string;
    generateImage: string;
    generatePlaceholder: string;
    generate: string;
    generating: string;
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
        bondStrength: "Bond Strength",
        bondLine: (name) => `You and ${name} share a growing connection. Keep chatting to deepen your bond.`,
        mood: "Mood",
        moodLine: (name, mood) => `${name} is feeling ${mood}`,
        happy: "Happy",
        content: "Content",
        excited: "Excited",
        calm: "Calm",
        memories: "Memories",
        gallerySection: "Gallery",
        noImages: "No images generated yet.",
        setAvatar: "Set Avatar",
        generateImage: "Generate Image",
        generatePlaceholder: "Describe the image you want to generate...",
        generate: "Generate",
        generating: "Generating...",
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
        bondStrength: "قوة الرابطة",
        bondLine: (name) => `إنت و${name} بينكم حاجة بتكبر. كمّل كلام معاها وهيتبقى أقوى.`,
        mood: "المزاج",
        moodLine: (name, mood) => `${name} حاسس/ة إنه ${mood}`,
        happy: "مبسوط",
        content: "راضي",
        excited: "متحمس",
        calm: "هادي",
        memories: "الذكريات",
        gallerySection: "المعرض",
        noImages: "لسه مفيش صور اتعملت.",
        setAvatar: "خليها الصورة الأساسية",
        generateImage: "اعمل صورة",
        generatePlaceholder: "اوصف الصورة اللي عايزها...",
        generate: "اعمل",
        generating: "بنعملها...",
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
