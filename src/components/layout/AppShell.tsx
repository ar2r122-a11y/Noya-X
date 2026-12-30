import CharacterThemeSync from "../theme/CharacterThemeSync";
import ReminderWatcher from "../ReminderWatcher";
import CharacterNudgeWatcher from "../CharacterNudgeWatcher";
import { Outlet } from "react-router-dom";
import { useState } from "react";
import Sidebar from "./Sidebar";
import TopNavbar from "./TopNavbar";
import clsx from "clsx";
import { useAppLang } from "../../lib/shellStrings";

export default function AppShell() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const lang = useAppLang();

    return (
        <div className="app-shell" dir={lang === "ar" ? "rtl" : "ltr"}>
            <CharacterThemeSync />
            <ReminderWatcher />
            <CharacterNudgeWatcher />
            <TopNavbar />
            <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
            <button
                className={clsx("mobile-menu-btn", { open: sidebarOpen })}
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label={lang === "ar" ? "القائمة" : "Toggle menu"}
            >
                <span className="material-symbols-outlined" aria-hidden="true">menu</span>
            </button>
            <main className={clsx("app-main", { "sidebar-open": sidebarOpen })}>
                <div className="app-content"><Outlet /></div>
            </main>
            <div
                className={clsx("sidebar-overlay", { open: sidebarOpen })}
                onClick={() => setSidebarOpen(false)}
            />
        </div>
    );
}
