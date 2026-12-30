import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";

const NAV_ITEMS = [
    { path: "/discover", label: "Discover", icon: "explore" },
    { path: "/chats", label: "Chats", icon: "chat_bubble" },
    { path: "/characters", label: "Characters", icon: "groups" },
    { path: "/story", label: "Story", icon: "auto_stories" },
    { path: "/favorites", label: "Favorites", icon: "star" },
    { path: "/gallery", label: "Gallery", icon: "photo_library" },
    { path: "/world", label: "World", icon: "public" },
    { path: "/settings", label: "Settings", icon: "settings" },
];

const CREATE_ITEMS = [
    { path: "/characters/create", label: "Character", icon: "person_add" },
    { path: "/characters/create", label: "Image", icon: "image" },
    { path: "/characters/create", label: "Story", icon: "auto_stories" },
    { path: "/characters/create", label: "World", icon: "public" },
];

export default function Sidebar({ open, onNavigate, onClose }: { open?: boolean; onNavigate?: () => void; onClose?: () => void }) {
    const navigate = useNavigate();
    const location = useLocation();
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
                    aria-label={collapsed ? "Expand sidebar" : "Close sidebar"}
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        {collapsed ? "chevron_right" : "chevron_left"}
                    </span>
                </button>
            </div>

            {!collapsed && (
                <div className="sidebar-attribution">
                    Powered by Nova X AI
                </div>
            )}

            <nav className="sidebar-nav">
                {NAV_ITEMS.map((item) => (
                    <button
                        key={item.path + item.label}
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
                        {!collapsed && <span className="sidebar-label">{item.label}</span>}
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
                                <span className="sidebar-label">Create</span>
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
                                    key={item.path + item.label}
                                    className="sidebar-submenu-item"
                                    onClick={() => {
                                        navigate(item.path);
                                        onNavigate?.();
                                    }}
                                >
                                    <span className="material-symbols-outlined sidebar-icon" aria-hidden="true">
                                        {item.icon}
                                    </span>
                                    <span className="sidebar-label">{item.label}</span>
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
                    {!collapsed && <span>New Character</span>}
                </button>
                {!collapsed && (
                    <div className="sidebar-account" onClick={() => navigate("/settings")}>
                        <div className="sidebar-account-avatar">
                            <span className="material-symbols-outlined" aria-hidden="true">person</span>
                        </div>
                        <div className="sidebar-account-info">
                            <div className="sidebar-account-name">Account</div>
                            <div className="sidebar-account-email">Local profile</div>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
