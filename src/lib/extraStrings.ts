/**
 * Gallery and Story in both languages.
 * English is the app's own language; Arabic is the variant behind the switch.
 */
import type { Lang } from "./browseStrings";

export interface GalleryStrings {
    back: string;
    title: string;
    sub: string;
    emptyTitle: string;
    emptyBody: string;
    emptyAction: string;
    favorite: string;
    unfavorite: string;
    delete: string;
    close: string;
    count: (n: number) => string;
}

export interface StoryStrings {
    eyebrow: string;
    fallbackTitle: (name: string) => string;
    sub: string;
    chapterOf: (order: number, total: number) => string;
    progressMeta: (done: number, turns: number) => string;
    status: Record<string, string>;
    opensAfter: (n: number) => string;
    youAreHere: string;
    sceneEyebrow: string;
    location: string;
    missingPiece: string;
    continueInChat: string;
    emptyTitle: string;
    emptyBody: string;
    emptyAction: string;
}

export const GALLERY_STRINGS: Record<Lang, GalleryStrings> = {
    en: {
        back: "Home",
        title: "Gallery",
        sub: "Every picture you and a character made together, in one place.",
        emptyTitle: "Nothing here yet",
        emptyBody: "Pictures you make with a character land here on their own.",
        emptyAction: "Go to Characters",
        favorite: "Favorite",
        unfavorite: "Remove from favorites",
        delete: "Delete",
        close: "Close",
        count: (n) => (n === 1 ? "1 picture" : `${n} pictures`),
    },
    ar: {
        back: "الرئيسية",
        title: "المعرض",
        sub: "كل صورة عملتها إنت وشخصية مع بعض، في مكان واحد.",
        emptyTitle: "لسه مفيش حاجة هنا",
        emptyBody: "الصور اللي بتعملها مع شخصية بتنزل هنا لوحدها.",
        emptyAction: "روح للشخصيات",
        favorite: "حطها في المفضلة",
        unfavorite: "شيلها من المفضلة",
        delete: "امسحها",
        close: "اقفل",
        count: (n) => (n === 1 ? "صورة واحدة" : `${n} صورة`),
    },
};

export const STORY_STRINGS: Record<Lang, StoryStrings> = {
    en: {
        eyebrow: "Story",
        fallbackTitle: (name) => `${name} story`,
        sub: "Chapters open as the conversation moves. What is still missing is the reason to come back.",
        chapterOf: (order, total) => `Chapter ${order} of ${total}`,
        progressMeta: (done, turns) => `${done} done · ${turns} messages`,
        status: { open: "Open now", done: "Done", locked: "Locked" },
        opensAfter: (n) => `Opens after ${n} messages.`,
        youAreHere: "You are here",
        sceneEyebrow: "Current scene",
        location: "Location",
        missingPiece: "Missing piece",
        continueInChat: "Continue in chat",
        emptyTitle: "No story yet",
        emptyBody: "A story starts the moment a character exists. Create one and the first chapter opens on its own.",
        emptyAction: "Create a character",
    },
    ar: {
        eyebrow: "القصة",
        fallbackTitle: (name) => `قصة ${name}`,
        sub: "الفصول بتتفتح مع الكلام. اللي لسه ناقص هو السبب إنك ترجع.",
        chapterOf: (order, total) => `فصل ${order} من ${total}`,
        progressMeta: (done, turns) => `${done} خلصوا · ${turns} رسالة`,
        status: { open: "مفتوح دلوقتي", done: "خلص", locked: "مقفول" },
        opensAfter: (n) => `بيفتح بعد ${n} رسالة.`,
        youAreHere: "إنت هنا",
        sceneEyebrow: "المشهد الحالي",
        location: "المكان",
        missingPiece: "الناقص",
        continueInChat: "كمّل في المحادثة",
        emptyTitle: "لسه مفيش قصة",
        emptyBody: "القصة بتبدأ أول ما تبقى فيه شخصية. اعمل واحدة وأول فصل هيتفتح لوحده.",
        emptyAction: "اعمل شخصية",
    },
};

export interface WorldStrings {
    emptyTitle: string;
    emptyBody: string;
    emptyAction: string;
    opening: string;
    eyebrow: string;
    worldNameLabel: string;
    namePlaceholder: string;
    descriptionPlaceholder: string;
    saving: string;
    saveBtn: string;
    advance30: string;
    goTo: (name: string) => string;
    places: string;
    timePassed: string;
    messages: string;
    engine: string;
    notInitialised: string;
    minutesShort: string;
    rightNow: string;
    emptyRoom: string;
    nothingHappened: string;
    placesInWorld: string;
    here: string;
    remove: (name: string) => string;
    noPlaces: string;
    newPlace: string;
    whatItsLike: string;
    addPlace: string;
    notesHead: string;
    notesPlaceholder: string;
    seenHead: string;
    nothingYet: string;
    now: string;
    opensAfter: (n: number) => string;
    savedWorld: string;
    notSaved: (err: string) => string;
    timeMoved: (n: number) => string;
    timeNotMoved: string;
    placeUpdated: string;
    placeNotConfirmed: (err: string) => string;
    placeAdded: string;
    placeAddedNotConfirmed: (err: string) => string;
}

export const WORLD_STRINGS: Record<Lang, WorldStrings> = {
    en: {
        emptyTitle: "No world yet",
        emptyBody: "A world appears when a character does. Create one and their place opens with the first chapter.",
        emptyAction: "Create a character",
        opening: "Opening the world…",
        eyebrow: "World",
        worldNameLabel: "World name",
        namePlaceholder: "Name this place",
        descriptionPlaceholder: "What is this place like? Light, weather, the sound it makes.",
        saving: "Saving…",
        saveBtn: "Save to the world engine",
        advance30: "Advance 30 minutes",
        goTo: (name) => `Go to ${name}`,
        places: "Places",
        timePassed: "Time passed",
        messages: "Messages",
        engine: "Engine",
        notInitialised: "not initialised",
        minutesShort: "min",
        rightNow: "Right now",
        emptyRoom: "An empty room",
        nothingHappened: "Nothing has happened here yet. Add a place below, or send the first message and the story fills it in.",
        placesInWorld: "Places in this world",
        here: "here",
        remove: (name) => `Remove ${name}`,
        noPlaces: "No places yet.",
        newPlace: "New place",
        whatItsLike: "What it is like",
        addPlace: "Add place",
        notesHead: "Notes that stay true",
        notesPlaceholder: "Facts about this world: who lives where, what changed, what must not be forgotten.",
        seenHead: "What this place has seen",
        nothingYet: "Nothing yet. The first chapter opens with your first message.",
        now: "now",
        opensAfter: (n) => `Opens after ${n} messages.`,
        savedWorld: "World and description saved to the world engine.",
        notSaved: (err) => `The world engine did not accept the change${err ? ` (${err})` : ""}.`,
        timeMoved: (n) => `Time moved ${n} minutes in the world engine.`,
        timeNotMoved: "The world engine did not move the clock.",
        placeUpdated: "Place updated in the world engine.",
        placeNotConfirmed: (err) => `Place saved here; the world engine did not confirm it${err ? ` (${err})` : ""}.`,
        placeAdded: "Place added, registered and the character moved there in the world engine.",
        placeAddedNotConfirmed: (err) => `Place added here; the world engine did not confirm it${err ? ` (${err})` : ""}.`,
    },
    ar: {
        emptyTitle: "لسه مفيش عالم",
        emptyBody: "العالم بيظهر أول ما تبقى فيه شخصية. اعمل واحدة ومكانها هيتفتح مع أول فصل.",
        emptyAction: "اعمل شخصية",
        opening: "بيفتح العالم…",
        eyebrow: "العالم",
        worldNameLabel: "اسم العالم",
        namePlaceholder: "سمّي المكان ده",
        descriptionPlaceholder: "المكان ده شكله إيه؟ النور، الجو، والصوت اللي بيطلعه.",
        saving: "بيحفظ…",
        saveBtn: "احفظ في محرك العالم",
        advance30: "قدّم الوقت ٣٠ دقيقة",
        goTo: (name) => `روح لـ ${name}`,
        places: "الأماكن",
        timePassed: "الوقت اللي عدّى",
        messages: "الرسايل",
        engine: "المحرك",
        notInitialised: "مش متظبط",
        minutesShort: "دقيقة",
        rightNow: "دلوقتي",
        emptyRoom: "أوضة فاضية",
        nothingHappened: "لسه مفيش حاجة حصلت هنا. ضيف مكان تحت، أو ابعت أول رسالة والقصة هتملاها.",
        placesInWorld: "أماكن في العالم ده",
        here: "هنا",
        remove: (name) => `شيل ${name}`,
        noPlaces: "لسه مفيش أماكن.",
        newPlace: "مكان جديد",
        whatItsLike: "شكله إيه",
        addPlace: "ضيف مكان",
        notesHead: "حاجات بتفضل ثابتة",
        notesPlaceholder: "حقائق عن العالم ده: مين ساكن فين، إيه اللي اتغير، وإيه اللي مينفعش يتنسي.",
        seenHead: "اللي المكان ده شافه",
        nothingYet: "لسه مفيش. أول فصل بيفتح مع أول رسالة منك.",
        now: "دلوقتي",
        opensAfter: (n) => `بيفتح بعد ${n} رسالة.`,
        savedWorld: "العالم والوصف اتحفظوا في محرك العالم.",
        notSaved: (err) => `محرك العالم ما قبلش التغيير${err ? ` (${err})` : ""}.`,
        timeMoved: (n) => `الوقت اتحرك ${n} دقيقة في محرك العالم.`,
        timeNotMoved: "محرك العالم ما حرّكش الساعة.",
        placeUpdated: "المكان اتحدّث في محرك العالم.",
        placeNotConfirmed: (err) => `المكان اتحفظ هنا؛ بس محرك العالم ما أكّدوش${err ? ` (${err})` : ""}.`,
        placeAdded: "المكان اتضاف واتسجل، والشخصية اتنقلت له في محرك العالم.",
        placeAddedNotConfirmed: (err) => `المكان اتضاف هنا؛ بس محرك العالم ما أكّدوش${err ? ` (${err})` : ""}.`,
    },
};
