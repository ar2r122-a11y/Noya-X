/**
 * The way in: the first screen anyone sees, in both languages.
 *
 * English is the app's own language and the default; Arabic is a choice the
 * user flips here (and anywhere else the switch appears), remembered on this
 * browser.
 */
export type Lang = "en" | "ar";

export interface LoginStrings {
    brand: string;
    headline: string;
    headlineAccent: string;
    promise: string;
    quotes: string[];
    names: Record<string, string>;
    sheetTitle: { login: string; register: string };
    quoteWho: string;
    signIn: string;
    createAccount: string;
    signInSub: string;
    createSub: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    forgot: string;
    busy: string;
    noAccount: string;
    hasAccount: string;
    language: string;
    languageOther: string;
    features: [string, string, string];
    errors: Record<string, string>;
    legal: string;
}

export const LOGIN_STRINGS: Record<Lang, LoginStrings> = {
    en: {
        brand: "Noya X",
        headline: "Characters that remember you.",
        headlineAccent: "",
        promise: "Characters with a life of their own, stories that carry on, and a world that remembers what you said.",
        names: { Huda: "Huda", Layla: "Layla", Farida: "Farida" },
        sheetTitle: { login: "Welcome back", register: "Make an account" },
        quotes: [
            "You are late, and I already ordered for you.",
            "Tell me the part you left out last time.",
            "I kept the light on. Sit down.",
        ],
        quoteWho: "Waiting for you",
        signIn: "Sign in",
        createAccount: "Create account",
        signInSub: "Your characters, conversations and memories are where you left them.",
        createSub: "One account, and the first one here runs the place.",
        email: "Email",
        emailPlaceholder: "you@example.com",
        password: "Password",
        passwordPlaceholder: "At least 8 characters",
        forgot: "Forgot your password?",
        busy: "One moment…",
        noAccount: "No account yet? Create one",
        hasAccount: "Already have an account? Sign in",
        language: "العربية",
        languageOther: "English",
        features: ["Talks back in character", "Remembers the thread", "Keeps going without you"],
        errors: {
            "invalid-credentials": "That email and password do not match.",
            "email-taken": "That email already has an account.",
            "invalid-email-or-password": "Use a real email and at least 8 characters.",
            "account-disabled": "This account is switched off.",
            "accounts-not-configured": "Accounts are not set up on this copy of the app.",
            "login-failed": "That did not go through. Try again.",
            "register-failed": "The account could not be made. Try again.",
        },
        legal: "Private by default. Nothing you write leaves this app.",
    },
    ar: {
        brand: "Noya X",
        headline: "شخصيات بتفتكرك.",
        headlineAccent: "",
        promise: "شخصيات ليها حياة لوحدها، قصص بتكمّل، وعالم فاكر اللي قلته.",
        names: { Huda: "هدى", Layla: "ليلى", Farida: "فريدة" },
        sheetTitle: { login: "أهلًا بيك تاني", register: "اعمل حساب" },
        quotes: [
            "إنت متأخر، وأنا طلبت لك خلاص.",
            "قوللي الحتة اللي سبتها المرة اللي فاتت.",
            "سِبت النور شغال. اقعد.",
        ],
        quoteWho: "مستنياك",
        signIn: "تسجيل الدخول",
        createAccount: "اعمل حساب",
        signInSub: "شخصياتك ومحادثاتك وذكرياتك زي ما سيبتها.",
        createSub: "حساب واحد، وأول حساب هنا هو اللي بيدير.",
        email: "الإيميل",
        emailPlaceholder: "you@example.com",
        password: "كلمة السر",
        passwordPlaceholder: "٨ حروف على الأقل",
        forgot: "نسيت كلمة السر؟",
        busy: "لحظة…",
        noAccount: "مفيش حساب؟ اعمل واحد",
        hasAccount: "عندك حساب؟ سجّل دخول",
        language: "English",
        languageOther: "العربية",
        features: ["بترد عليك وهي في الشخصية", "بتفتكر آخر كلام", "بتكمّل لوحدها"],
        errors: {
            "invalid-credentials": "الإيميل أو كلمة السر مش مظبوطين.",
            "email-taken": "الإيميل ده عليه حساب خلاص.",
            "invalid-email-or-password": "اكتب إيميل صح و٨ حروف على الأقل.",
            "account-disabled": "الحساب ده متوقف.",
            "accounts-not-configured": "الحسابات مش متظبطة على النسخة دي.",
            "login-failed": "محصلش حاجة. جرّب تاني.",
            "register-failed": "الحساب ماتعملش. جرّب تاني.",
        },
        legal: "خاص في الأساس. اللي بتكتبه مابيخرجش من التطبيق.",
    },
};

export function readLang(): Lang {
    if (typeof localStorage === "undefined") return "en";
    return localStorage.getItem("noya-lang") === "ar" ? "ar" : "en";
}

export function writeLang(lang: Lang) {
    if (typeof localStorage !== "undefined") localStorage.setItem("noya-lang", lang);
}
