import { useEffect, useState } from "react";
import { useAuthStore } from "../../lib/state/AuthStore";
import NotificationsBell from "../NotificationsBell";
import { useNavigate } from "react-router-dom";

export default function TopNavbar() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const initial = (user?.displayName || user?.email || "").trim().charAt(0).toUpperCase();
    // On a phone the long placeholder was cut mid-word ("Search (").
    const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth <= 768);
    useEffect(() => {
        const query = window.matchMedia("(max-width: 768px)");
        const onChange = () => setNarrow(query.matches);
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);
    return (
        <header className="top-navbar">
            <div className="top-navbar-search">
                <input
                    type="text"
                    placeholder={narrow ? "Search" : "Search characters, stories, or memories..."}
                    aria-label="Search"
                />
                <span className="material-symbols-outlined search-icon" aria-hidden="true">
                    search
                </span>
            </div>

            <div className="top-navbar-actions">
                <NotificationsBell />
                <button
                    className="top-navbar-btn"
                    aria-label="Settings"
                    title="Settings"
                    type="button"
                    onClick={() => navigate("/settings")}
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        settings
                    </span>
                </button>
                <button
                    className="top-navbar-avatar"
                    aria-label="Account"
                    title="Account"
                    type="button"
                    onClick={() => navigate("/settings")}
                >
                    {initial ? (
                        <span className="top-navbar-avatar-letter" aria-hidden="true">{initial}</span>
                    ) : (
                        <span className="material-symbols-outlined" aria-hidden="true">person</span>
                    )}
                </button>
            </div>
        </header>
    );
}
