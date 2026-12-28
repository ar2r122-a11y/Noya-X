import CharacterThemeSync from "../theme/CharacterThemeSync";
import { Outlet } from "react-router-dom";
import { useState } from "react";
import Sidebar from "./Sidebar";
import TopNavbar from "./TopNavbar";
import clsx from "clsx";

export default function AppShell() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="app-shell">
            <CharacterThemeSync />
            <TopNavbar />
            <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
            <button
                className="mobile-menu-btn"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle menu"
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
