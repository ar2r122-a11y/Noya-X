import { useEffect } from "react";
import { useAppStore } from "../../lib/state/CharacterStore";
import { applyCharacterPalette, paletteFromImage } from "../../lib/theme/characterPalette";

/** Keeps the character theme tied to whichever portrait is in play. */
export default function CharacterThemeSync() {
    const characters = useAppStore((state) => state.characters);
    const currentCharacterId = useAppStore((state) => state.currentCharacterId);

    const portrait =
        characters.find((character) => character.id === currentCharacterId)?.avatarImageId ??
        characters.find((character) => character.avatarImageId)?.avatarImageId ??
        null;

    useEffect(() => {
        if (document.documentElement.dataset.theme !== "character") return;
        let cancelled = false;
        void paletteFromImage(portrait ?? "").then((palette) => {
            if (!cancelled) applyCharacterPalette(palette);
        });
        return () => {
            cancelled = true;
        };
    }, [portrait, currentCharacterId]);

    useEffect(() => {
        const observer = new MutationObserver(() => {
            if (document.documentElement.dataset.theme === "character") {
                void paletteFromImage(portrait ?? "").then(applyCharacterPalette);
            }
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        return () => observer.disconnect();
    }, [portrait]);

    return null;
}
