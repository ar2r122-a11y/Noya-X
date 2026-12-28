import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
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
import World from "./pages/World";
import AppShell from "./components/layout/AppShell";

export default function App() {
    useEffect(() => {
        document.title = "Noya X";
    }, []);

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Welcome />} />
                <Route element={<AppShell />}>
                    <Route path="/home" element={<Home />} />
                    <Route path="/discover" element={<Discover />} />
                    <Route path="/chats" element={<ChatsList />} />
                    <Route path="/characters" element={<Characters />} />
                    <Route path="/favorites" element={<Favorites />} />
                    <Route path="/characters/create" element={<CharacterCreate />} />
                    <Route path="/characters/:id" element={<CharacterDetail />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/story/:storyId" element={<Story />} />
                    <Route path="/story" element={<Story />} />
                    <Route path="/world" element={<World />} />
                    <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
