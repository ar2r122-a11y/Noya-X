import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminPanel from "../components/AdminPanel";
import AccountPanel from "../components/AccountPanel";
import { useAuthStore } from "../lib/state/AuthStore";
import { useAppLang } from "../lib/shellStrings";
import { writeLang } from "../lib/loginStrings";

export default function Settings() {
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();
    const lang = useAppLang();
    const [language, setLanguage] = useState<"en" | "ar">(lang);
    const copy = {
        en: {
            title: "Settings",
            sub: "Manage your preferences and account",
            appearance: "Appearance",
            appearanceNote: "Palette. Every colour in the app reads from these two sets.",
            notifications: "Notifications",
            notificationsNote:
                "A nudge when a message of theirs has been waiting a day without an answer. It shows up under the bell, and as a phone notification if you allow them.",
            notificationsOn: "Phone notifications are on",
            notificationsAsk: "Allow phone notifications",
            notificationsDenied: "The browser is blocking them. You can allow them from the site settings.",
            notificationsUnsupported: "This browser cannot show them. The bell still works.",
            privacy: "Privacy",
            privacyNote: "Privacy settings coming soon.",
            language: "Language",
            languageNote: "English is the app's own language. Arabic is a full variant: the whole interface flips with its direction.",
            themes: {
                aurora: ["Aurora", "Violet, indigo, cool light"],
                ember: ["Ember", "Amber, ember, warm light"],
                editorial: ["Editorial", "Paper, serif, printed page"],
                character: ["Character", "Colours lifted from the portrait"],
            } as Record<string, [string, string]>,
        },
        ar: {
            title: "الإعدادات",
            sub: "اضبط تفضيلاتك وحسابك",
            appearance: "الشكل",
            appearanceNote: "الألوان. كل لون في التطبيق بيتقرا من المجموعتين دول.",
            notifications: "الإشعارات",
            notificationsNote: "تنبيه لما رسالة منهم تستنى يوم من غير رد. بيظهر تحت الجرس، وكإشعار على الموبايل لو سمحت بيه.",
            notificationsOn: "إشعارات الموبايل شغالة",
            notificationsAsk: "اسمح بإشعارات الموبايل",
            notificationsDenied: "المتصفح مانعهم. تقدر تسمح بيهم من إعدادات الموقع.",
            notificationsUnsupported: "المتصفح ده مش بيعرضهم. الجرس لسه شغال.",
            privacy: "الخصوصية",
            privacyNote: "إعدادات الخصوصية جاية قريب.",
            language: "اللغة",
            languageNote: "التطبيق إنجليزي في الأساس، والعربي اختيار كامل — الواجهة بتتقلب مع اتجاهها.",
            themes: {
                aurora: ["أورورا", "بنفسجي ونيلي ونور بارد"],
                ember: ["جمْر", "عنبري ونور دافي"],
                editorial: ["تحريري", "ورق وخط مطبوع"],
                character: ["الشخصية", "ألوان متاخدة من البورتريه"],
            } as Record<string, [string, string]>,
        },
    }[language];
    // The whole app follows this, and it survives a reload: writeLang stores it
    // and the reload picks it up from there.
    const applyLanguage = (next: "en" | "ar") => {
        setLanguage(next);
        writeLang(next);
        window.location.reload();
    };
    const [notifications, setNotifications] = useState<string>(() =>
        typeof Notification === "undefined" ? "unsupported" : Notification.permission
    );
    const [theme, setTheme] = useState(() => {
        const saved = typeof localStorage !== "undefined" ? localStorage.getItem("nova-theme") : null;
        return ["aurora", "ember", "editorial", "character"].includes(saved ?? "") ? (saved as string) : "aurora";
    });

    const applyTheme = (next: string) => {
        setTheme(next);
        document.documentElement.dataset.theme = next;
        try {
            localStorage.setItem("nova-theme", next);
        } catch {
            // private mode: the palette still applies for this session
        }
    };

    return (
        <div className="page" dir={language === "ar" ? "rtl" : "ltr"}>
            <div className="profile-content">
                <div className="profile-header">
                    <div className="profile-primary-info">
                        <h1 className="profile-name">{copy.title}</h1>
                        <p className="profile-title">{copy.sub}</p>
                    </div>
                </div>

                <div className="profile-sections">
                    <div className="profile-section">
                        <h3 className="section-label">{copy.language}</h3>
                        <p className="section-text">{copy.languageNote}</p>
                        <div className="theme-options" style={{ marginTop: 10 }}>
                            <button
                                className={language === "en" ? "primary" : "secondary"}
                                onClick={() => applyLanguage("en")}
                            >
                                English
                            </button>
                            <button
                                className={language === "ar" ? "primary" : "secondary"}
                                onClick={() => applyLanguage("ar")}
                            >
                                العربية
                            </button>
                        </div>
                    </div>

                    <div className="profile-section">
                        <h3 className="section-label">{copy.appearance}</h3>
                        <p className="section-text">{copy.appearanceNote}</p>
                        <div className="theme-picker">
                            {(["aurora", "ember", "editorial", "character"] as const).map((id) => ({
                                id,
                                name: copy.themes[id][0],
                                note: copy.themes[id][1],
                            })).map((option) => (
                                <button
                                    key={option.id}
                                    className={`theme-option ${theme === option.id ? "active" : ""}`}
                                    data-preview={option.id}
                                    onClick={() => applyTheme(option.id)}
                                >
                                    <span className="theme-swatch" />
                                    <strong>{option.name}</strong>
                                    <span className="theme-note">{option.note}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="profile-section">
                        <h3 className="section-label">{copy.notifications}</h3>
                        <p className="section-text">{copy.notificationsNote}</p>
                        <button
                            className="account-button"
                            onClick={async () => {
                                if (typeof Notification === "undefined") {
                                    setNotifications("unsupported");
                                    return;
                                }
                                const result = await Notification.requestPermission();
                                setNotifications(result);
                            }}
                        >
                            {notifications === "granted" ? copy.notificationsOn : copy.notificationsAsk}
                        </button>
                        {notifications === "denied" && (
                            <p className="account-error">{copy.notificationsDenied}</p>
                        )}
                        {notifications === "unsupported" && (
                            <p className="account-note">{copy.notificationsUnsupported}</p>
                        )}
                    </div>

                    <div className="profile-section">
                        <h3 className="section-label">{copy.privacy}</h3>
                        <p className="section-text">{copy.privacyNote}</p>
                    </div>

                    {user && <AccountPanel />}

                    <div className="profile-section">
                        <h3 className="section-label">{lang === "ar" ? "الحساب" : "Account"}</h3>
                        {user ? (
                            <>
                                <p className="section-text">
                                    {lang === "ar" ? "داخل بصفة " : "Signed in as "}
                                    <strong dir="ltr">{user.email}</strong>
                                    {" · "}
                                    {user.role === "admin" ? (lang === "ar" ? "مدير" : "admin") : lang === "ar" ? "عضو" : user.role}
                                </p>
                                <button
                                    className="admin-toggle"
                                    onClick={async () => {
                                        await logout();
                                        navigate("/login");
                                    }}
                                >
                                    {lang === "ar" ? "اخرج" : "Sign out"}
                                </button>
                            </>
                        ) : (
                            <p className="section-text">
                                {lang === "ar" ? "الحسابات مش متاحة في البيئة دي." : "Accounts are not enabled in this environment."}
                            </p>
                        )}
                    </div>

                    {user?.role === "admin" && <AdminPanel />}
                </div>
            </div>
        </div>
    );
}
