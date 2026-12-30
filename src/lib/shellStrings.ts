/**
 * The app shell around every page: the top bar, the drawer and the chat's own
 * chrome. English is the default; Arabic is a full variant, so the shell
 * follows the same `?lang=ar` switch the pages use and remembers the choice.
 */
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { Lang } from "./createStrings";

const KEY = "noya-lang";

export interface ShellStrings {
    search: string;
    searchShort: string;
    settings: string;
    account: string;
    notifications: string;
    menu: string;
    nav: Record<string, string>;
    createGroup: string;
    newCharacter: string;
    localProfile: string;
    poweredBy: string;
    online: string;
    typing: string;
    speaking: string;
    messagePlaceholder: string;
    waiting: string;
}

export const SHELL_STRINGS: Record<Lang, ShellStrings> = {
    en: {
        search: "Search characters, stories, or memories...",
        searchShort: "Search",
        settings: "Settings",
        account: "Account",
        notifications: "Notifications",
        menu: "Toggle menu",
        nav: {
            "/discover": "Discover",
            "/chats": "Chats",
            "/characters": "Characters",
            "/story": "Story",
            "/favorites": "Favorites",
            "/gallery": "Gallery",
            "/world": "World",
            "/settings": "Settings",
        },
        createGroup: "Create",
        newCharacter: "New Character",
        localProfile: "Local profile",
        poweredBy: "Powered by Nova X AI",
        online: "Online",
        typing: "Typing...",
        speaking: "Speaking...",
        messagePlaceholder: "Type a message...",
        waiting: "Waiting for response...",
    },
    ar: {
        search: "ابحث في الشخصيات والقصص...",
        searchShort: "ابحث",
        settings: "الإعدادات",
        account: "الحساب",
        notifications: "الإشعارات",
        menu: "القائمة",
        nav: {
            "/discover": "اكتشف",
            "/chats": "المحادثات",
            "/characters": "الشخصيات",
            "/story": "القصص",
            "/favorites": "المفضلة",
            "/gallery": "المعرض",
            "/world": "العالم",
            "/settings": "الإعدادات",
        },
        createGroup: "إنشاء",
        newCharacter: "شخصية جديدة",
        localProfile: "حساب محلي",
        poweredBy: "مدعوم بـ Nova X AI",
        online: "متصل",
        typing: "بيكتب...",
        speaking: "بيتكلم...",
        messagePlaceholder: "اكتب رسالة...",
        waiting: "مستني الرد...",
    },
};

/**
 * The language the whole app is in: the URL wins, then the last choice this
 * browser made, then English.
 */
export function useAppLang(): Lang {
    const [params] = useSearchParams();
    const param = params.get("lang");
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    const lang: Lang = param === "ar" || param === "en" ? (param as Lang) : stored === "ar" ? "ar" : "en";

    useEffect(() => {
        if ((param === "ar" || param === "en") && typeof localStorage !== "undefined") {
            localStorage.setItem(KEY, param);
        }
    }, [param]);

    return lang;
}
