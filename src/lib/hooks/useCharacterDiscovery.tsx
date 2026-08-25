import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore, Character } from "../state/CharacterStore";
import { loadCharactersFromEngine } from "../engine/CharacterDataLoader";
import CharacterCard from "../../components/features/CharacterCard";

export type SortOption = "newest" | "oldest" | "name-asc" | "name-desc" | "favorites";

const CATEGORIES = ["All", "Fantasy", "Sci-Fi", "Romance", "Mystery", "Comedy", "Drama", "Action"];
const LOAD_TIMEOUT = 15000;

export function useCharacterDiscovery(options: { showFavoritesByDefault?: boolean } = {}) {
    const navigate = useNavigate();
    const { showFavoritesByDefault = false } = options;

    const characters = useAppStore((s) => s.characters);
    const images = useAppStore((s) => s.images);
    const favoriteCharacterIds = useAppStore((s) => s.favoriteCharacterIds);
    const recentCharacterIds = useAppStore((s) => s.recentCharacterIds);
    const lastVisitedAt = useAppStore((s) => s.lastVisitedAt);
    const mergeCharacters = useAppStore((s) => s.mergeCharacters);
    const setLoading = useAppStore((s) => s.setLoading);
    const setError = useAppStore((s) => s.setError);
    const toggleFavoriteCharacter = useAppStore((s) => s.toggleFavoriteCharacter);
    const addRecentCharacter = useAppStore((s) => s.addRecentCharacter);
    const isFavoriteCharacter = useAppStore((s) => s.isFavoriteCharacter);
    const engineLoading = useAppStore((s) => s.isLoading);
    const engineError = useAppStore((s) => s.error);

    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("All");
    const [showFavoritesOnly, setShowFavoritesOnly] = useState(showFavoritesByDefault);
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const loadedRef = useRef(false);

    useEffect(() => {
        if (loadedRef.current) return;

        let cancelled = false;
        let timeoutId: ReturnType<typeof setTimeout>;

        setLoading(true);
        setError(null);

        timeoutId = setTimeout(() => {
            if (!cancelled) {
                setError("Character loading is taking longer than expected. Please check your connection and try again.");
                setLoading(false);
            }
        }, LOAD_TIMEOUT);

        loadCharactersFromEngine()
            .then((fromEngine) => {
                if (cancelled) return;
                clearTimeout(timeoutId);
                if (fromEngine.length > 0) {
                    mergeCharacters(fromEngine);
                }
                loadedRef.current = true;
                setLoading(false);
            })
            .catch((err) => {
                if (!cancelled) {
                    clearTimeout(timeoutId);
                    setError(err instanceof Error ? err.message : "Failed to load characters");
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
            clearTimeout(timeoutId);
        };
    }, [mergeCharacters, setLoading, setError]);

    const isFreshLoading = engineLoading && characters.length === 0;

    const filteredCharacters = useMemo(() => {
        let result = [...characters];

        if (showFavoritesOnly) {
            result = result.filter((c) => favoriteCharacterIds.includes(c.id));
        }
        if (activeCategory !== "All") {
            result = result.filter(
                (c) =>
                    c.tags.some((t) => t.toLowerCase() === activeCategory.toLowerCase()) ||
                    c.role.toLowerCase() === activeCategory.toLowerCase(),
            );
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (c) =>
                    c.name.toLowerCase().includes(q) ||
                    c.description.toLowerCase().includes(q) ||
                    c.tags.some((t) => t.toLowerCase().includes(q)),
            );
        }

        switch (sortBy) {
            case "newest":
                result.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                break;
            case "oldest":
                result.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
                break;
            case "name-asc":
                result.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case "name-desc":
                result.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case "favorites":
                result.sort((a, b) => {
                    const aFav = favoriteCharacterIds.includes(a.id) ? 1 : 0;
                    const bFav = favoriteCharacterIds.includes(b.id) ? 1 : 0;
                    return bFav - aFav;
                });
                break;
        }

        return result;
    }, [characters, activeCategory, searchQuery, favoriteCharacterIds, showFavoritesOnly, sortBy]);

    const recentlyUsed = useMemo(() => {
        return recentCharacterIds
            .map((id) => characters.find((c) => c.id === id))
            .filter((c): c is Character => c != null)
            .sort((a, b) => (lastVisitedAt[b.id] || 0) - (lastVisitedAt[a.id] || 0));
    }, [recentCharacterIds, characters, lastVisitedAt]);

    const favorites = useMemo(() => {
        return characters.filter((c) => favoriteCharacterIds.includes(c.id));
    }, [characters, favoriteCharacterIds]);

    const trending = useMemo(() => {
        const favorited = characters.filter((c) => favoriteCharacterIds.includes(c.id));
        const newest = [...characters].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const combined = [...favorited, ...newest.filter((c) => !favorited.includes(c))];
        return combined.slice(0, 12);
    }, [characters, favoriteCharacterIds]);

    const recentImages = useMemo(() => {
        return images.slice(0, 8);
    }, [images]);

    const handleStartChat = (id: string) => {
        addRecentCharacter(id);
        navigate(`/chat?characterId=${id}`);
    };

    const handleViewProfile = (id: string) => {
        addRecentCharacter(id);
        navigate(`/characters/${id}`);
    };

    const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        toggleFavoriteCharacter(id);
    };

    const clearAllFilters = () => {
        setSearchQuery("");
        setActiveCategory("All");
        setShowFavoritesOnly(false);
        setSortBy("newest");
    };

    const hasActiveFilters = searchQuery.trim().length > 0 || activeCategory !== "All" || showFavoritesOnly || sortBy !== "newest";

    const renderCard = (char: Character) => (
        <CharacterCard
            key={char.id}
            character={char}
            isFavorite={isFavoriteCharacter(char.id)}
            onClick={() => handleViewProfile(char.id)}
            onToggleFavorite={(e: React.MouseEvent) => handleToggleFavorite(char.id, e)}
            onStartChat={(e: React.MouseEvent) => {
                e.stopPropagation();
                handleStartChat(char.id);
            }}
        />
    );

    return {
        characters,
        images,
        favoriteCharacterIds,
        recentCharacterIds,
        engineLoading,
        engineError,
        isFreshLoading,
        searchQuery,
        setSearchQuery,
        activeCategory,
        setActiveCategory,
        showFavoritesOnly,
        setShowFavoritesOnly,
        sortBy,
        setSortBy,
        filteredCharacters,
        recentlyUsed,
        favorites,
        trending,
        recentImages,
        hasActiveFilters,
        handleStartChat,
        handleViewProfile,
        handleToggleFavorite,
        clearAllFilters,
        renderCard,
        CATEGORIES,
        setError,
    };
}
