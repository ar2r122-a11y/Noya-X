/**
 * The account panel inside Settings, in both languages.
 * English is the app's own language; Arabic is the variant behind the switch.
 */
import type { Lang } from "./browseStrings";

export interface AccountStrings {
    profile: string;
    profileText: string;
    displayName: string;
    save: string;
    saving: string;
    saved: string;
    saveError: string;
    password: string;
    passwordText: string;
    currentPassword: string;
    newPassword: string;
    repeatPassword: string;
    changing: string;
    changed: string;
    changePassword: string;
    errShort: string;
    errMismatch: string;
    errWrong: string;
    errChange: string;
    changedNote: (devices: number) => string;
    recovery: string;
    recoveryText: string;
    making: string;
    generate: string;
    copyLink: string;
    copied: string;
    makeNew: string;
    recoveryOnce: string;
    recoveryUntil: (time: string) => string;
    recoveryError: string;
    devices: string;
    checking: string;
    onlyThis: string;
    others: (n: number) => string;
    signOutOthers: string;
    signOutThis: string;
    noOthersNote: string;
    signedOutNote: (n: number) => string;
}

export const ACCOUNT_STRINGS: Record<Lang, AccountStrings> = {
    en: {
        profile: "Profile",
        profileText: "The name this account shows.",
        displayName: "Display name",
        save: "Save",
        saving: "Saving…",
        saved: "Saved",
        saveError: "Could not save the name.",
        password: "Password",
        passwordText: "Changing it signs out every other device.",
        currentPassword: "Current password",
        newPassword: "New password (8+ characters)",
        repeatPassword: "Repeat the new password",
        changing: "Changing…",
        changed: "Changed",
        changePassword: "Change password",
        errShort: "New password needs at least 8 characters.",
        errMismatch: "The two new passwords do not match.",
        errWrong: "That current password is not right.",
        errChange: "Could not change the password.",
        changedNote: (n) => (n ? `Password changed. ${n} other device${n === 1 ? "" : "s"} signed out.` : "Password changed."),
        recovery: "Recovery link",
        recoveryText:
            "For when the password is gone. Make a link, keep it somewhere safe, and open it to set a new password. It works once, for one hour. It is never emailed, and it never contains the password itself.",
        making: "Making the link…",
        generate: "Generate recovery link",
        copyLink: "Copy link",
        copied: "Copied",
        makeNew: "Make a new one",
        recoveryOnce: "Good for one hour, once.",
        recoveryUntil: (time) => `Good until ${time}, once.`,
        recoveryError: "Could not make the link. Try again.",
        devices: "Devices",
        checking: "Checking signed-in devices…",
        onlyThis: "Only this device is signed in.",
        others: (n) => `${n} other device${n === 1 ? "" : "s"} signed in.`,
        signOutOthers: "Sign out other devices",
        signOutThis: "Sign out of this device",
        noOthersNote: "No other devices were signed in.",
        signedOutNote: (n) => `${n} device${n === 1 ? "" : "s"} signed out.`,
    },
    ar: {
        profile: "البروفايل",
        profileText: "الاسم اللي الحساب بيظهر بيه.",
        displayName: "الاسم اللي بيظهر",
        save: "احفظ",
        saving: "بيحفظ…",
        saved: "اتحفظ",
        saveError: "الاسم ما اتحفظش.",
        password: "كلمة السر",
        passwordText: "لو غيّرتها، كل جهاز تاني هيتخرّج.",
        currentPassword: "كلمة السر الحالية",
        newPassword: "كلمة سر جديدة (٨ حروف أو أكتر)",
        repeatPassword: "كرر كلمة السر الجديدة",
        changing: "بيغيّر…",
        changed: "اتغيّرت",
        changePassword: "غيّر كلمة السر",
        errShort: "كلمة السر الجديدة محتاجة ٨ حروف على الأقل.",
        errMismatch: "كلمتين السر مش زي بعض.",
        errWrong: "كلمة السر الحالية مش صح.",
        errChange: "كلمة السر ما اتغيّرتش.",
        changedNote: (n) => (n ? `كلمة السر اتغيّرت. ${n} جهاز تاني اتخرّج.` : "كلمة السر اتغيّرت."),
        recovery: "لينك الاسترجاع",
        recoveryText:
            "لوقت ما كلمة السر تبقى مش معاك. اعمل لينك، احفظه في مكان أمين، وافتحه عشان تحط كلمة سر جديدة. بيشتغل مرة واحدة، لمدة ساعة. مش بيتبعت في إيميل، ومش فيه كلمة السر نفسها.",
        making: "بيعمل اللينك…",
        generate: "اعمل لينك استرجاع",
        copyLink: "انسخ اللينك",
        copied: "اتنسخ",
        makeNew: "اعمل واحد جديد",
        recoveryOnce: "صالح ساعة واحدة، مرة واحدة.",
        recoveryUntil: (time) => `صالح لحد ${time}، مرة واحدة.`,
        recoveryError: "اللينك ما اتعملش. جرب تاني.",
        devices: "الأجهزة",
        checking: "بيشوف الأجهزة اللي داخلة…",
        onlyThis: "مفيش غير الجهاز ده داخل.",
        others: (n) => `${n} جهاز تاني داخل.`,
        signOutOthers: "خرّج الأجهزة التانية",
        signOutThis: "اخرج من الجهاز ده",
        noOthersNote: "مفيش أجهزة تانية كانت داخلة.",
        signedOutNote: (n) => `${n} جهاز اتخرّج.`,
    },
};
