import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import { SHELL_STRINGS, useAppLang } from "../../lib/shellStrings";

const NAV_ITEMS = [
    { path: "/discover", icon: "explore" },
    { path: "/chats", icon: "chat_bubble" },
    { path: "/characters", icon: "groups" },
    { path: "/story", icon: "auto_stories" },
    { path: "/favorites", icon: "star" },
    { path: "/gallery", icon: "photo_library" },
    { path: "/world", icon: "public" },
    { path: "/settings", icon: "settings" },
];

/** The four things the Create group opens: the words, per language. */
const CREATE_LABELS: Record<"en" | "ar", Record<string, string>> = {
    en: { person_add: "Character", image: "Image", auto_stories: "Story", public: "World" },
    ar: { person_add: "شخصية", image: "صورة", auto_stories: "قصة", public: "عالم" },
};

const CREATE_ITEMS = [
    { path: "/characters/create", icon: "person_add" },
    { path: "/characters/create", icon: "image" },
    { path: "/characters/create", icon: "auto_stories" },
    { path: "/characters/create", icon: "public" },
];

export default function Sidebar({ open, onNavigate, onClose }: { open?: boolean; onNavigate?: () => void; onClose?: () => void }) {
    const navigate = useNavigate();
    const location = useLocation();
    const lang = useAppLang();
    const t = SHELL_STRINGS[lang];
    const [collapsed, setCollapsed] = useState(false);
    // On a phone the drawer is an overlay, so its toggle has to close it rather
    // than narrow it to a strip.
    const closeOrCollapse = () => {
        const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;
        if (narrow && onClose) {
            onClose();
            return;
        }
        setCollapsed(!collapsed);
    };
    const [createExpanded, setCreateExpanded] = useState(false);

    return (
        <aside
            className={clsx("sidebar", { collapsed, open })}
        >
            <div className="sidebar-header">
                <div className="sidebar-brand" onClick={() => navigate("/home")}>
                    <span className="sidebar-logo">
                        <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                    </span>
                    {!collapsed && <span className="sidebar-title">Noya X</span>}
                </div>
                <button
                    className="sidebar-toggle"
                    onClick={closeOrCollapse}
                    aria-label={collapsed ? (lang === "ar" ? "افتح القائمة" : "Expand sidebar") : t.menu}
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        {collapsed ? "chevron_right" : "chevron_left"}
                    </span>
                </button>
            </div>

            {!collapsed && (
                <div className="sidebar-attribution">
                    {t.poweredBy}
                </div>
            )}

            <nav className="sidebar-nav">
                {NAV_ITEMS.map((item) => (
                    <button
                        key={item.path + item.icon}
                        className={clsx("sidebar-link", {
                            active: location.pathname === item.path,
                        })}
                        onClick={() => {
                            navigate(item.path);
                            onNavigate?.();
                        }}
                    >
                        <span className="material-symbols-outlined sidebar-icon" aria-hidden="true">
                            {item.icon}
                        </span>
                        {!collapsed && <span className="sidebar-label">{t.nav[item.path]}</span>}
                    </button>
                ))}

                <div className="sidebar-submenu">
                    <button
                        className={clsx("sidebar-link", "sidebar-submenu-trigger", {
                            active: location.pathname === "/characters/create",
                        })}
                        onClick={() => !collapsed && setCreateExpanded(!createExpanded)}
                    >
                        <span className="material-symbols-outlined sidebar-icon" aria-hidden="true">add_circle</span>
                        {!collapsed && (
                            <>
                                <span className="sidebar-label">{t.createGroup}</span>
                                <span className="material-symbols-outlined sidebar-arrow" aria-hidden="true">
                                    {createExpanded ? "expand_more" : "chevron_right"}
                                </span>
                            </>
                        )}
                    </button>
                    {createExpanded && !collapsed && (
                        <div className="sidebar-submenu-items">
                            {CREATE_ITEMS.map((item) => (
                                <button
                                    key={item.path + item.icon}
                                    className="sidebar-submenu-item"
                                    onClick={() => {
                                        navigate(item.path);
                                        onNavigate?.();
                                    }}
                                >
                                    <span className="material-symbols-outlined sidebar-icon" aria-hidden="true">
                                        {item.icon}
                                    </span>
                                    <span className="sidebar-label">{CREATE_LABELS[lang][item.icon]}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </nav>

            <div className="sidebar-footer">
                <button
                    className="sidebar-create-btn"
                    onClick={() => {
                        navigate("/characters/create");
                        onNavigate?.();
                    }}
                >
                    <span className="material-symbols-outlined sidebar-icon" aria-hidden="true">add</span>
                    {!collapsed && <span>{t.newCharacter}</span>}
                </button>
                {!collapsed && (
                    <div className="sidebar-account" onClick={() => navigate("/settings")}>
                        <div className="sidebar-account-avatar">
                            <span className="material-symbols-outlined" aria-hidden="true">person</span>
                        </div>
                        <div className="sidebar-account-info">
                            <div className="sidebar-account-name">{t.account}</div>
                            <div className="sidebar-account-email">{t.localProfile}</div>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
