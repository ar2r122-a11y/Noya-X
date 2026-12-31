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
        <div className="page">
            <div className="profile-content">
                <div className="profile-header">
                    <div className="profile-primary-info">
                        <h1 className="profile-name">Settings</h1>
                        <p className="profile-title">Manage your preferences and account</p>
                    </div>
                </div>

                <div className="profile-sections">
                    <div className="profile-section">
                        <h3 className="section-label">{language === "ar" ? "اللغة" : "Language"}</h3>
                        <p className="section-text">
                            {language === "ar"
                                ? "التطبيق إنجليزي في الأساس، والعربي اختيار كامل — الواجهة بتتقلب مع اتجاهها."
                                : "English is the app's own language. Arabic is a full variant: the whole interface flips with its direction."}
                        </p>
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
                        <h3 className="section-label">Appearance</h3>
                        <p className="section-text">Palette. Every colour in the app reads from these two sets.</p>
                        <div className="theme-picker">
                            {[
                                { id: "aurora", name: "Aurora", note: "Violet, indigo, cool light" },
                                { id: "ember", name: "Ember", note: "Amber, ember, warm light" },
                                { id: "editorial", name: "Editorial", note: "Paper, serif, printed page" },
                                { id: "character", name: "Character", note: "Colours lifted from the portrait" },
                            ].map((option) => (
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
                        <h3 className="section-label">Notifications</h3>
                        <p className="section-text">
                            A nudge when a message of theirs has been waiting a day without an answer. It shows up under the
                            bell, and as a phone notification if you allow them.
                        </p>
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
                            {notifications === "granted" ? "Phone notifications are on" : "Allow phone notifications"}
                        </button>
                        {notifications === "denied" && (
                            <p className="account-error">The browser is blocking them. You can allow them from the site settings.</p>
                        )}
                        {notifications === "unsupported" && (
                            <p className="account-note">This browser cannot show them. The bell still works.</p>
                        )}
                    </div>

                    <div className="profile-section">
                        <h3 className="section-label">Privacy</h3>
                        <p className="section-text">Privacy settings coming soon.</p>
                    </div>

                    {user && <AccountPanel />}

                    <div className="profile-section">
                        <h3 className="section-label">Account</h3>
                        {user ? (
                            <>
                                <p className="section-text">
                                    Signed in as <strong>{user.email}</strong> · {user.role}
                                </p>
                                <button
                                    className="admin-toggle"
                                    onClick={async () => {
                                        await logout();
                                        navigate("/login");
                                    }}
                                >
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <p className="section-text">Accounts are not enabled in this environment.</p>
                        )}
                    </div>

                    {user?.role === "admin" && <AdminPanel />}
                </div>
            </div>
        </div>
    );
}
