/**
 * Every word of the character-creation flow, in both languages.
 *
 * English is the default; Arabic is a full variant with the page mirrored.
 * Nothing in this flow is written twice by hand: the page reads its labels,
 * its step questions, the option names and the sentences it builds (the
 * tagline, the first line, the counters) from here.
 */

export type Lang = "en" | "ar";

export interface OptionCopy {
    label: string;
    sub?: string;
}

export interface CreateStrings {
    eyebrow: string;
    back: string;
    next: string;
    create: string;
    creating: string;
    drawing: string;
    optional: string;
    requiredHint: string;
    optionalHint: string;
    describeThem: string;
    namePlaceholder: string;
    descriptionPlaceholder: string;
    aboutLabel: string;
    socialLabel: string;
    storyLabel: string;
    openingLabel: string;
    aboutPlaceholder: string;
    socialPlaceholder: string;
    storyPlaceholder: string;
    openingPlaceholder: string;
    imageGenerateTitle: string;
    imageGenerateSub: string;
    imageUploadTitle: string;
    imageUploadSub: string;
    portraitPromptLabel: string;
    portraitPromptPlaceholder: string;
    portraitNote: string;
    chooseImage: string;
    readyTitle: (name: string) => string;
    replyTo: (name: string) => string;
    viewProfile: string;
    stepOf: (step: number, total: number) => string;
    previewStep: (step: number, total: number) => string;
    voiceTag: (voice: string) => string;
    tagline: (parts: { trait: string; look: string; background: string; voice: string }) => string;
    openingFor: (traitId: string) => string;
    steps: Record<string, { title: string; sub: string }>;
    options: Record<string, Record<string, OptionCopy>>;
}

/** Digits follow the language: ٤ in Arabic, 4 in English. */
export function num(value: number | string, lang: Lang): string {
    const text = String(value);
    if (lang !== "ar") return text;
    const map = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
    return text.replace(/[0-9]/g, (d) => map[Number(d)]);
}

const EN_OPENINGS: Record<string, string> = {
    Loyal: "I'm not going anywhere. Start wherever you like.",
    Curious: "Tell me the part you left out last time.",
    Bold: "Say it plainly. I can take it.",
    Gentle: "Take your time. I'm listening.",
    Witty: "You look like someone with a story and no alibi.",
    Stoic: "I'm here. Say what you came to say.",
};

const AR_OPENINGS: Record<string, string> = {
    Loyal: "أنا مش ماشي. ابدأ من أي حتة تحبها.",
    Curious: "قوللي الحتة اللي سبتها المرة اللي فاتت.",
    Bold: "قولها على المكشوف. أنا أستحمل.",
    Gentle: "خد وقتك. أنا سامعك.",
    Witty: "شكلك واحد عنده حكاية ومفيش له عذر.",
    Stoic: "أنا هنا. قول اللي جيت تقوله.",
};

const FALLBACK_OPENING = "I've been waiting for you to start.";
const FALLBACK_OPENING_AR = "مستنيك تبدأ.";

export const CREATE_STRINGS: Record<Lang, CreateStrings> = {
    en: {
        eyebrow: "New character",
        back: "Back",
        next: "Next",
        create: "Create character",
        creating: "Creating...",
        drawing: "Drawing their portrait...",
        optional: "optional",
        requiredHint: "Required — at least a sentence.",
        optionalHint: "Optional, but it makes them real.",
        describeThem: "Describe them",
        namePlaceholder: "Type a name",
        descriptionPlaceholder:
            "In your own words: what they look like, how they carry themselves, the one detail that makes them them.",
        aboutLabel: "Detailed description",
        socialLabel: "Social life",
        storyLabel: "Backstory",
        openingLabel: "Opening message",
        aboutPlaceholder:
            "In detail: how they look, how they speak, what they want, what they hide, the habits that make them recognisable.",
        socialPlaceholder: "What they do for a living, who they are close to, how they come across to strangers.",
        storyPlaceholder: "The part of their life that still shapes them today.",
        openingPlaceholder: "The first line they would send you. One or two sentences is enough.",
        imageGenerateTitle: "Generate from a description",
        imageGenerateSub: "We draw the portrait from your choices and the text below.",
        imageUploadTitle: "Upload a picture",
        imageUploadSub: "Use an image you already have and keep building on it.",
        portraitPromptLabel: "What should the portrait show?",
        portraitPromptPlaceholder: "Half-body portrait, soft window light, looking straight at the camera.",
        portraitNote: "Your choices above are always included.",
        chooseImage: "Choose an image",
        readyTitle: (name) => `${name} is ready`,
        replyTo: (name) => `Reply to ${name}`,
        viewProfile: "View profile",
        stepOf: (step, total) => `Step ${step} of ${total}`,
        previewStep: (step, total) => `Step ${step} of ${total}`,
        voiceTag: (voice) => `${voice} voice`,
        tagline: ({ trait, look, background, voice }) => {
            const parts: string[] = [];
            if (trait) parts.push(trait.toLowerCase());
            if (look) parts.push(`${look.toLowerCase()} eyes`);
            const who = parts.length ? parts.join(", ") : "still forming";
            const where = background ? ` Keeps ${background.toLowerCase()} close.` : "";
            const speaks = voice ? ` Speaks ${voice}.` : "";
            return `${who.charAt(0).toUpperCase()}${who.slice(1)}.${where}${speaks}`.replace(/\s+/g, " ").trim();
        },
        openingFor: (traitId) => EN_OPENINGS[traitId] || FALLBACK_OPENING,
        steps: {
            style: { title: "How should they be drawn?", sub: "This sets the art style of every portrait you see next." },
            origin: { title: "Where are they from?", sub: "Faces, features and the small details of where they grew up." },
            age: { title: "How old are they?", sub: "Age changes the voice as much as the face." },
            hair: { title: "Their hair?", sub: "Shape first." },
            hairColor: { title: "And the colour?", sub: "Same face, different light." },
            look: { title: "What do people notice first?", sub: "The expression they wear when they are not performing." },
            trait: { title: "What are they like?", sub: "One trait leads the rest of who they are." },
            voice: { title: "How do they speak?", sub: "This is the line you will read first." },
            background: { title: "Where did they come from?", sub: "A short past gives the present weight." },
            interests: { title: "What do they care about?", sub: "Pick as many as fit." },
            about: {
                title: "Describe them in detail",
                sub: "Who they are, how they talk, what they carry. This is the character the chat reads.",
            },
            social: { title: "Their life around other people", sub: "Work, friends, family, what people say about them." },
            story: { title: "Their story so far", sub: "Where they come from and what brought them here." },
            opening: {
                title: "The first thing they say",
                sub: "Their opening message. Leave it empty and they will improvise.",
            },
            image: { title: "Their portrait", sub: "Generate it from a description, or upload a picture you already have." },
            name: { title: "What is their name?", sub: "The last thing before they speak." },
        },
        options: {
            style: {
                realistic: { label: "Realistic", sub: "Photographic, natural skin" },
                anime: { label: "Anime", sub: "Clean lines, cel shading" },
                painterly: { label: "Painterly", sub: "Soft brush strokes" },
            },
            origin: {
                mediterranean: { label: "Mediterranean", sub: "Olive skin, dark waves" },
                northern: { label: "Northern", sub: "Fair skin, light eyes" },
                eastern: { label: "Eastern", sub: "Straight dark hair" },
            },
            age: {
                "22": { label: "Early twenties", sub: "Fresh, open" },
                "32": { label: "Thirties", sub: "Composed, settled" },
                "45": { label: "Forties", sub: "Mature, warm" },
            },
            hair: {
                "long straight": { label: "Long straight" },
                wavy: { label: "Wavy" },
                bob: { label: "Bob" },
                curly: { label: "Curly" },
                braided: { label: "Braided" },
                ponytail: { label: "Ponytail" },
            },
            hairColor: {
                black: { label: "Black" },
                brown: { label: "Brown" },
                auburn: { label: "Auburn" },
                blonde: { label: "Blonde" },
                silver: { label: "Silver" },
                violet: { label: "Violet" },
            },
            look: {
                calm: { label: "Calm", sub: "Soft, unhurried" },
                sharp: { label: "Sharp", sub: "Direct, decided" },
                warm: { label: "Warm", sub: "Open, friendly" },
                mysterious: { label: "Mysterious", sub: "Half in shadow" },
                playful: { label: "Playful", sub: "Quick, teasing" },
                elegant: { label: "Elegant", sub: "Poised, refined" },
            },
            trait: {
                Loyal: { label: "Loyal", sub: "Stays, no matter what" },
                Curious: { label: "Curious", sub: "Asks the next question" },
                Bold: { label: "Bold", sub: "Moves first" },
                Gentle: { label: "Gentle", sub: "Careful with people" },
                Witty: { label: "Witty", sub: "Finds the joke" },
                Stoic: { label: "Stoic", sub: "Steady under weight" },
            },
            voice: {
                soft: { label: "Soft", sub: "Low, close, unhurried" },
                playful: { label: "Playful", sub: "Bright, quick" },
                direct: { label: "Direct", sub: "Plain, no padding" },
                low: { label: "Low", sub: "Quiet, deliberate" },
            },
            background: {
                city: { label: "Neon city", sub: "Grew up between late trains" },
                academy: { label: "Old academy", sub: "Raised in libraries and rules" },
                coast: { label: "Quiet coast", sub: "Left a small town to see more" },
            },
            interests: {
                books: { label: "Books" },
                music: { label: "Music" },
                travel: { label: "Travel" },
                art: { label: "Art" },
                technology: { label: "Technology" },
                nature: { label: "Nature" },
            },
        },
    },

    ar: {
        eyebrow: "شخصية جديدة",
        back: "رجوع",
        next: "التالي",
        create: "اعمل الشخصية",
        creating: "بنعملها…",
        drawing: "بنرسم البورتريه…",
        optional: "اختياري",
        requiredHint: "مطلوب — جملة على الأقل.",
        optionalHint: "اختياري، بس هو اللي بيخليها حقيقية.",
        describeThem: "اوصفها",
        namePlaceholder: "اكتب اسم",
        descriptionPlaceholder: "بكلامك: شكلها، طريقة وقفتها، والتفصيلة اللي بتخليها هي.",
        aboutLabel: "وصف تفصيلي",
        socialLabel: "حياتها الاجتماعية",
        storyLabel: "حكايتها",
        openingLabel: "أول رسالة منها",
        aboutPlaceholder: "بالتفصيل: شكلها، بتتكلم إزاي، عايزة إيه، بتخبي إيه، والعادات اللي بتخليها معروفة.",
        socialPlaceholder: "بتشتغل إيه، مين قريبين منها، وبتظهر إزاي لغريب.",
        storyPlaceholder: "الجزء من حياتها اللي لسه بيأثر فيها.",
        openingPlaceholder: "أول جملة هتبعتها. جملة أو اتنين كفاية.",
        imageGenerateTitle: "ارسمها من وصف",
        imageGenerateSub: "بنرسم البورتريه من اختياراتك والنص اللي تحت.",
        imageUploadTitle: "ارفع صورة",
        imageUploadSub: "استخدم صورة عندك وكمّل عليها.",
        portraitPromptLabel: "البورتريه يوضح إيه؟",
        portraitPromptPlaceholder: "نص جسم، نور شباك هادي، وتبص للكاميرا.",
        portraitNote: "اختياراتك فوق بتتضمن دايمًا.",
        chooseImage: "اختار صورة",
        readyTitle: (name) => `تم إنشاء ${name}`,
        replyTo: (name) => `اتكلم مع ${name}`,
        viewProfile: "شوف البروفايل",
        stepOf: (step, total) => `الخطوة ${num(step, "ar")} من ${num(total, "ar")}`,
        previewStep: (step, total) => `الخطوة ${num(step, "ar")} من ${num(total, "ar")}`,
        voiceTag: (voice) => `صوت ${voice}`,
        tagline: ({ trait, look, background, voice }) => {
            if (!trait && !look) return "لسه بتتشكل.";
            const who = [trait, look ? `ونظرة ${look}` : ""].filter(Boolean).join("، ");
            const where = background ? `، و${background} لسه جواها` : "";
            const speaks = voice ? `، وصوتها ${voice}` : "";
            return `${who}${where}${speaks}.`;
        },
        openingFor: (traitId) => AR_OPENINGS[traitId] || FALLBACK_OPENING_AR,
        steps: {
            style: { title: "تترسم إزاي؟", sub: "ده اللي بيحدد ستايل كل بورتريه جاي." },
            origin: { title: "أصلها منين؟", sub: "الملامح والتفاصيل الصغيرة اللي جاية من مكان نشأتها." },
            age: { title: "عندها كام سنة؟", sub: "السن بيغيّر الصوت زي ما بيغيّر الوش." },
            hair: { title: "شعرها؟", sub: "الشكل الأول." },
            hairColor: { title: "ولونه؟", sub: "نفس الوش، نور مختلف." },
            look: { title: "الناس بتلاحظ إيه الأول؟", sub: "النظرة اللي على وشها وهي مش بتمثل." },
            trait: { title: "طبعها إيه؟", sub: "صفة واحدة بتقود الباقي." },
            voice: { title: "بتتكلم إزاي؟", sub: "ده الصوت اللي هتسمعه الأول." },
            background: { title: "جاية منين؟", sub: "ماضي قصير بيدي للحاضر وزنه." },
            interests: { title: "بتهتم بإيه؟", sub: "اختار اللي يناسبها، مفيش عدد." },
            about: { title: "اوصفها بالتفصيل", sub: "هي مين، بتتكلم إزاي، وبتشيل إيه. ده اللي الشات بيقراه." },
            social: { title: "حياتها مع الناس", sub: "الشغل، الصحاب، العيلة، والناس بتقول عنها إيه." },
            story: { title: "حكايتها لحد دلوقتي", sub: "جاية منين وإيه اللي جابها هنا." },
            opening: { title: "أول حاجة بتقولها", sub: "رسالتها الافتتاحية. لو سيبتها فاضية هتتصرف لوحدها." },
            image: { title: "البورتريه", sub: "ارسمه من وصف، أو ارفع صورة عندك." },
            name: { title: "اسمها إيه؟", sub: "آخر حاجة قبل ما تتكلم." },
        },
        options: {
            style: {
                realistic: { label: "واقعي", sub: "جلد طبيعي، زي الصور" },
                anime: { label: "أنيمي", sub: "خطوط نضيفة وتظليل مسطح" },
                painterly: { label: "رسم زيت", sub: "فرشاة ناعمة" },
            },
            origin: {
                mediterranean: { label: "متوسطي", sub: "بشرة زيتوني وشعر غامق مموج" },
                northern: { label: "شمالي", sub: "بشرة فاتحة وعيون فاتحة" },
                eastern: { label: "شرقي", sub: "شعر غامق مفرود" },
            },
            age: {
                "22": { label: "أول العشرينات", sub: "طازة ومنفتحة" },
                "32": { label: "التلاتينات", sub: "هادي وثابت" },
                "45": { label: "الأربعينات", sub: "ناضج ودافي" },
            },
            hair: {
                "long straight": { label: "مفرود طويل" },
                wavy: { label: "مموج" },
                bob: { label: "بوب" },
                curly: { label: "كيرلي" },
                braided: { label: "ضفيرة" },
                ponytail: { label: "ديل حصان" },
            },
            hairColor: {
                black: { label: "أسود" },
                brown: { label: "بني" },
                auburn: { label: "نحاسي" },
                blonde: { label: "أشقر" },
                silver: { label: "فضي" },
                violet: { label: "بنفسجي" },
            },
            look: {
                calm: { label: "هادي", sub: "ناعم ومتأني" },
                sharp: { label: "حاد", sub: "مباشر وحاسم" },
                warm: { label: "دافي", sub: "منفتح وودود" },
                mysterious: { label: "غامض", sub: "نصه في الضل" },
                playful: { label: "مرح", sub: "سريع ومداعب" },
                elegant: { label: "أنيق", sub: "متوازن وراقي" },
            },
            trait: {
                Loyal: { label: "مخلص", sub: "بيفضل مهما حصل" },
                Curious: { label: "فضولي", sub: "بيسأل السؤال اللي بعده" },
                Bold: { label: "جسور", sub: "بيتحرك الأول" },
                Gentle: { label: "لطيف", sub: "بيراعي الناس" },
                Witty: { label: "خفة دم", sub: "بيلاقي النكتة" },
                Stoic: { label: "راسخ", sub: "ثابت تحت الضغط" },
            },
            voice: {
                soft: { label: "هادي", sub: "واطي وقريب ومتأني" },
                playful: { label: "مرح", sub: "سريع ومضيء" },
                direct: { label: "مباشر", sub: "من غير لف" },
                low: { label: "واطي", sub: "ساكت ومتأني" },
            },
            background: {
                city: { label: "مدينة نيون", sub: "كبر بين قطرارات الليل" },
                academy: { label: "أكاديمية قديمة", sub: "اتربى في مكتبات وقواعد" },
                coast: { label: "ساحل هادي", sub: "ساب بلد صغيرة عشان يشوف أكتر" },
            },
            interests: {
                books: { label: "كتب" },
                music: { label: "مزيكا" },
                travel: { label: "سفر" },
                art: { label: "فن" },
                technology: { label: "تكنولوجيا" },
                nature: { label: "طبيعة" },
            },
        },
    },
};

export function createLangFrom(params: URLSearchParams): Lang {
    return params.get("lang") === "ar" ? "ar" : "en";
}
