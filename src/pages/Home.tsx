import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCharacterDiscovery } from "../lib/hooks/useCharacterDiscovery";
import CharacterCard from "../components/features/CharacterCard";
import { StoryEngineClient } from "../lib/engine/StoryEngineClient";
import clsx from "clsx";

interface StoryTeaser {
    storyId: string;
    title: string;
    description: string;
    status: string;
    characterId: string;
    characterName: string;
}

export default function Home() {
    const navigate = useNavigate();
    const discovery = useCharacterDiscovery();
    const {
        engineError,
        isFreshLoading,
        recentlyUsed,
        favorites,
        trending,
        recentImages,
        hasActiveFilters,
        clearAllFilters,
        renderCard,
        searchQuery,
        setSearchQuery,
        activeCategory,
        setActiveCategory,
        showFavoritesOnly,
        setShowFavoritesOnly,
        setError,
    } = discovery;

    const [stories, setStories] = useState<StoryTeaser[]>([]);
    const [loadingStories, setLoadingStories] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setLoadingStories(true);

        async function loadStories() {
            try {
                const storyEngine = await StoryEngineClient.getEngine();
                if (!storyEngine || cancelled) return;

                const teasers: StoryTeaser[] = [];
                const recentChars = recentlyUsed.slice(0, 5);

                for (const character of recentChars) {
                    try {
                        const summaries = await storyEngine.listStories({
                            requesterId: character.id,
                            status: "active",
                        });

                        for (const summary of summaries.slice(0, 2)) {
                            teasers.push({
                                storyId: summary.storyId,
                                title: summary.title,
                                description: summary.description,
                                status: summary.status,
                                characterId: character.id,
                                characterName: character.name,
                            });
                        }
                    } catch {
                        // skip character stories if unavailable
                    }
                }

                if (!cancelled) {
                    setStories(teasers.slice(0, 6));
                }
            } catch {
                // story context unavailable
            } finally {
                if (!cancelled) {
                    setLoadingStories(false);
                }
            }
        }

        if (recentlyUsed.length > 0) {
            loadStories();
        } else {
            setLoadingStories(false);
        }

        return () => {
            cancelled = true;
        };
    }, [recentlyUsed]);

    const allCharacters = discovery.characters;

    return (
        <div className="home-page">
            <section className="hero-section">
                <div className="hero-content">
                    <h1 className="hero-title">
                        Discover <span className="hero-accent">Companions</span>
                    </h1>
                    <p className="hero-subtitle">
                        Connect with unique AI companions. Find your perfect match and start a conversation.
                    </p>

                    <div className="search-container">
                        <div className="search-bar">
                            <span className="search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                placeholder="Search characters by name, description, or tags..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                dir="auto"
                                aria-label="Search characters"
                            />
                            {searchQuery && (
                                <button
                                    className="search-clear"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Clear search"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="hero-ctas">
                        <button className="primary" onClick={() => navigate("/characters/create")}>
                            + Create Character
                        </button>
                        <button className="secondary" onClick={() => navigate("/gallery")}>
                            🖼️ View Gallery
                        </button>
                    </div>
                </div>

                <div className="hero-stats">
                    <div className="stat">
                        <span className="stat-value">{discovery.characters.length}</span>
                        <span className="stat-label">Characters</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{discovery.favoriteCharacterIds.length}</span>
                        <span className="stat-label">Favorites</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{discovery.recentCharacterIds.length}</span>
                        <span className="stat-label">Recently Used</span>
                    </div>
                </div>
            </section>

            {engineError && discovery.characters.length === 0 && (
                <section className="section">
                    <div className="error-state">
                        <span className="error-icon" aria-hidden="true">⚠️</span>
                        <p className="error-message">{engineError}</p>
                        <button className="primary" onClick={() => window.location.reload()}>
                            Retry
                        </button>
                    </div>
                </section>
            )}

            {isFreshLoading && (
                <section className="section">
                    <div className="loading-state">
                        <div className="spinner" />
                        <p>Loading characters…</p>
                    </div>
                </section>
            )}

            {!isFreshLoading && discovery.characters.length === 0 && (
                <section className="section">
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">🚀</div>
                        <h2>No characters yet</h2>
                        <p>Create your first character to start discovering AI companions.</p>
                        <button className="primary" onClick={() => navigate("/characters/create")}>
                            Create Character
                        </button>
                    </div>
                </section>
            )}

            {!isFreshLoading && allCharacters.length > 0 && (
                <>
                    {recentlyUsed.length > 0 && !showFavoritesOnly && !searchQuery && activeCategory === "All" && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Continue Conversation</h2>
                                <span className="section-count">{recentlyUsed.length} recent</span>
                            </div>
                            <div className="character-row">
                                {recentlyUsed.map(renderCard)}
                            </div>
                        </section>
                    )}

                    {allCharacters.length > 0 && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Your Characters</h2>
                                <span className="section-count">{allCharacters.length} total</span>
                            </div>
                            <div className="character-grid">
                                {allCharacters.map(renderCard)}
                            </div>
                        </section>
                    )}

                    {!showFavoritesOnly && trending.length > 0 && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Trending</h2>
                                <span className="section-count">{trending.length} characters</span>
                            </div>
                            <div className="character-grid">
                                {trending.map(renderCard)}
                            </div>
                        </section>
                    )}

                    {!loadingStories && stories.length > 0 && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Stories / Worlds</h2>
                                <span className="section-count">{stories.length} active</span>
                            </div>
                            <div className="stories-row">
                                {stories.map((story) => (
                                    <div
                                        key={story.storyId}
                                        className="story-card"
                                        onClick={() => navigate(`/chat?characterId=${story.characterId}`)}
                                    >
                                        <div className="story-card-header">
                                            <span className="story-card-title">{story.title}</span>
                                            <span className={clsx("story-status", { active: story.status === "active" })}>
                                                {story.status}
                                            </span>
                                        </div>
                                        <p className="story-card-description">{story.description}</p>
                                        <span className="story-card-character">{story.characterName}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {!loadingStories && stories.length === 0 && recentlyUsed.length > 0 && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Stories / Worlds</h2>
                            </div>
                            <div className="story-teaser">
                                <p>Continue a conversation to explore stories and worlds.</p>
                                <button className="text-btn" onClick={() => navigate("/chats")}>
                                    View Chats
                                </button>
                            </div>
                        </section>
                    )}

                    {recentImages.length > 0 && !showFavoritesOnly && !searchQuery && activeCategory === "All" && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Recent Images</h2>
                                <span className="section-count">{recentImages.length} images</span>
                            </div>
                            <div className="recent-images-row">
                                {recentImages.map((img) => {
                                    const uri = img.candidates.find((c) => c.id === img.selectedCandidateId)?.uri || img.candidates[0]?.uri;
                                    return (
                                        <div key={img.id} className="recent-image-card" onClick={() => navigate(`/characters/${img.characterId}`)}>
                                            {uri && <img src={uri} alt={img.prompt} loading="lazy" />}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    <section className="section">
                        <div className="section-header">
                            <h2 className="section-title">
                                {hasActiveFilters ? "Matching Characters" : "All Characters"}
                            </h2>
                            <span className="section-count">{discovery.filteredCharacters.length} results</span>
                            {hasActiveFilters && (
                                <button className="text-btn" onClick={clearAllFilters}>
                                    Clear Filters
                                </button>
                            )}
                        </div>
                        {discovery.filteredCharacters.length === 0 ? (
                            <div className="empty-state">
                                <p>
                                    {searchQuery
                                        ? `No characters match "${searchQuery}".`
                                        : showFavoritesOnly
                                        ? "No favorite characters found."
                                        : "No characters match the selected filters."}
                                </p>
                                <button className="primary" onClick={clearAllFilters}>
                                    Clear Filters
                                </button>
                            </div>
                        ) : (
                            <div className="character-grid">
                                {discovery.filteredCharacters.map(renderCard)}
                            </div>
                        )}
                    </section>
                </>
            )}

            {engineError && discovery.characters.length > 0 && (
                <div className="error-banner-fixed">
                    <span>{engineError}</span>
                    <button className="error-dismiss" onClick={() => setError(null)}>×</button>
                </div>
            )}
        </div>
    );
}
