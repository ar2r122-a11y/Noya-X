import type { Character } from "./state/CharacterStore";

/**
 * The story blueprint is written here in code, not by the model, so its Arabic
 * is authored once in this file instead of being machine-translated on every
 * screen. The English in `StoryStore` stays the source; this is only what an
 * Arabic reader sees.
 *
 * The sentences avoid gendering the character: English says "they", Arabic has
 * no neutral pronoun, so the lines are built as nominal sentences that never
 * name the person's gender.
 */

const PLACES_AR: Record<string, string> = {
    "Neon city, after midnight": "مدينة النيون، بعد نص الليل",
    "The old academy, west wing": "الأكاديمية القديمة، الجناح الغربي",
    "The coast road, blue hour": "طريق الساحل، وقت الغروب",
    "Somewhere between two messages": "في مكان ما بين رسالتين",
};

export function arabicPlace(place: string | undefined): string {
    if (!place) return "";
    return PLACES_AR[place] ?? place;
}

/** The Arabic of a known blueprint place, or null when this one was not written here. */
export function arabicPlaceOrNull(place: string | undefined): string | null {
    if (!place) return null;
    return PLACES_AR[place] ?? null;
}

/** "Zeynab Farouk's place" is derived, not typed, so it can be said in Arabic. */
export function arabicWorldName(name: string | undefined): string | null {
    if (!name) return null;
    const match = /^(.+)'s place$/.exec(name);
    return match ? `مكان ${match[1]}` : null;
}

export interface ArabicChapter {
    title: string;
    hook: string;
    sceneTitle: string;
    sceneDescription: string;
}

const INTEREST_FALLBACK = "الحاجة اللي مش بيتشرحوش";

function interestOf(character: Partial<Character>): string {
    const list = character.personality?.interests ?? [];
    return list.length ? String(list[0]) : INTEREST_FALLBACK;
}

/** The Arabic twin of one blueprint chapter, or null when the id is not a blueprint chapter. */
export function arabicChapter(character: Partial<Character> | null, chapterId: string): ArabicChapter | null {
    if (!character) return null;
    const interest = interestOf(character);

    switch (chapterId) {
        case "ch-1":
            return {
                title: "أول تواصل",
                hook: "الردّ جه، بس مش على السؤال اللي سألته.",
                sceneTitle: "أول رسالة",
                sceneDescription: "الكلام بيبدأ بحاجة صغيرة. الأوضة ساكتة، والانتظار أطول من الرسالة نفسها.",
            };
        case "ch-2":
            return {
                title: "اللي سابوه بره",
                hook: "اسم مش عايزين يتقال بصوت عالي.",
                sceneTitle: "جملة ناقصة",
                sceneDescription: `الكلام بيوصل لحد ${interest} وبعدين يقف في النص. فيه حاجة لسه بتوجع.`,
            };
        case "ch-3":
            return {
                title: "باب متساب مفتوح",
                hook: "فيه حد تاني عارفهم أكتر مما بيعترفوا.",
                sceneTitle: "الناحية التانية من الباب",
                sceneDescription: "بتوصل رسالة مش عايزين يردّوا عليها وانت قاعد.",
            };
        case "ch-4":
            return {
                title: "التكلفة",
                hook: "إنك تختار حد معناه إنك تسيب حاجة.",
                sceneTitle: "المقايضة",
                sceneDescription: "لازم يتقرر إيه اللي يفضل وإيه اللي يتمشي، وأول مرة الكلام بيتقال بصراحة.",
            };
        case "ch-5":
            return {
                title: "آخر رسالة",
                hook: "الحاجة اللي كانت ناقصة بتتقال أخيرًا.",
                sceneTitle: "بعد",
                sceneDescription: "بيتقال الجزء اللي كان بيلفّ حواليه من أول رسالة.",
            };
        default:
            return null;
    }
}
