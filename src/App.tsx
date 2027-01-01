import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, type ReactNode } from "react";
import Login from "./pages/Login";
import { useAuthStore } from "./lib/state/AuthStore";
import { migrateLocalData } from "./lib/state/migrateLocalData";
import { syncAccountState } from "./lib/state/syncAccountState";
import "./styles/admin.css";
import Welcome from "./pages/Welcome";
import Home from "./pages/Home";
import Discover from "./pages/Discover";
import ChatsList from "./pages/ChatsList";
import Characters from "./pages/Characters";
import Favorites from "./pages/Favorites";
import CharacterCreate from "./pages/CharacterCreate";
import CharacterDetail from "./pages/CharacterDetail";
import Gallery from "./pages/Gallery";
import Chat from "./pages/Chat";
import Story from "./pages/Story";
import Settings from "./pages/Settings";
import ResetPassword from "./pages/ResetPassword";
import HomeDesign from "./pages/HomeDesign";
import World from "./pages/World";
// TEMPORARY: the voice-picking page (not linked from the app).
import VoicePreview from "./pages/VoicePreview";
import AppShell from "./components/layout/AppShell";

function RequireAuth({ children }: { children: ReactNode }) {
    const { user, enabled, checked, check } = useAuthStore();
    const location = useLocation();

    useEffect(() => {
        if (!checked) void check();
    }, [checked, check]);

    useEffect(() => {
        if (!user) return;
        // Pull what the account already holds first, then hand it anything this
        // browser has that the account does not. A new device used to land on an
        // empty app because only the second half existed.
        void (async () => {
            await syncAccountState();
            await migrateLocalData();
        })();
    }, [user]);

    if (!checked) {
        return (
            <div className="auth-splash">
                <span className="auth-splash-mark">Noya X</span>
            </div>
        );
    }
    if (enabled && !user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    return <>{children}</>;
}

export default function App() {
    useEffect(() => {
        document.title = "Noya X";
    }, []);

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/login" element={<Login />} />
                <Route path="/reset" element={<ResetPassword />} />
                <Route path="/design" element={<HomeDesign />} />
                {/* The approved design is the home. It carries its own top bar and
                    drawer, so it sits outside the old shell. */}
                {/* The conversation and the profile are full-window: each one has
                    its own header, and the old drawer belongs to the old shell. */}
                <Route
                    path="/chat"
                    element={
                        <RequireAuth>
                            <Chat />
                        </RequireAuth>
                    }
                />
                <Route
                    path="/characters/:id"
                    element={
                        <RequireAuth>
                            <CharacterDetail />
                        </RequireAuth>
                    }
                />
                <Route
                    path="/home"
                    element={
                        <RequireAuth>
                            <HomeDesign />
                        </RequireAuth>
                    }
                />
                <Route
                    element={
                        <RequireAuth>
                            <AppShell />
                        </RequireAuth>
                    }
                >
                    {/* The old page stays reachable while its sections move over. */}
                    <Route path="/home-classic" element={<Home />} />
                    <Route path="/discover" element={<Discover />} />
                    <Route path="/chats" element={<ChatsList />} />
                    <Route path="/characters" element={<Characters />} />
                    <Route path="/favorites" element={<Favorites />} />
                    <Route path="/characters/create" element={<CharacterCreate />} />

                    <Route path="/gallery" element={<Gallery />} />

                    <Route path="/story/:storyId" element={<Story />} />
                    <Route path="/story" element={<Story />} />
                    <Route path="/world" element={<World />} />
                    <Route path="/settings" element={<Settings />} />
                    {/* TEMPORARY: voice picking, remove with VoicePreview.tsx */}
                    <Route path="/voice-preview" element={<VoicePreview />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
