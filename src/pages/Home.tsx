import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCharacterDiscovery } from "../lib/hooks/useCharacterDiscovery";
import CharacterCard from "../components/features/CharacterCard";
import { StoryEngineClient } from "../lib/engine/StoryEngineClient";
import { useAppStore } from "../lib/state/CharacterStore";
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
    const featuredCharacter = recentlyUsed[0];

    return (
        <div className="home-page">
            {featuredCharacter && (
                <section className="featured-card" onClick={() => navigate(`/chat?characterId=${featuredCharacter.id}`)}>
                    <div
                        className="featured-card-bg"
                        style={{
                            backgroundImage: featuredCharacter.avatarImageId
                                ? `url(${featuredCharacter.avatarImageId})`
                                : "none",
                        }}
                    />
                    <div className="featured-card-overlay" />
                    <div className="featured-card-content">
                        <span className="featured-card-badge">Featured Conversation</span>
                        <h2 className="featured-card-title">{featuredCharacter.name}</h2>
                        <p className="featured-card-description">
                            Continue your conversation with {featuredCharacter.name}. {featuredCharacter.description || "Your AI companion is waiting."}
                        </p>
                        <button className="featured-card-btn" type="button">
                            Continue Chat
                            <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>
                </section>
            )}

            <div className="quick-actions">
                <button className="quick-action-card" type="button" onClick={() => navigate("/chats")}>
                    <span>New Chat</span>
                    <span className="material-symbols-outlined" aria-hidden="true">add_comment</span>
                </button>
                <button className="quick-action-card" type="button" onClick={() => navigate("/characters/create")}>
                    <span>Create Character</span>
                    <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
                </button>
                <button className="quick-action-card" type="button" onClick={() => navigate("/characters")}>
                    <span>Explore Characters</span>
                    <span className="material-symbols-outlined" aria-hidden="true">groups</span>
                </button>
                <button className="quick-action-card" type="button" onClick={() => navigate("/story")}>
                    <span>Explore Stories</span>
                    <span className="material-symbols-outlined" aria-hidden="true">travel_explore</span>
                </button>
            </div>

            {!featuredCharacter && (
                <section className="section">
                    <div className="hero-content">
                        <h1 className="hero-title">
                            Discover <span className="hero-accent">Companions</span>
                        </h1>
                        <p className="hero-subtitle">
                            Connect with unique AI companions. Find your perfect match and start a conversation.
                        </p>

                        <div className="search-container">
                            <div className="search-bar">
                                <span className="search-icon material-symbols-outlined" aria-hidden="true">search</span>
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
                                View Gallery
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
            )}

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
                                <h2 className="section-title">Recent Conversations</h2>
                                <span className="section-actions">
                                    <span className="section-count">{recentlyUsed.length} recent</span>
                                    <button className="text-btn" type="button" onClick={() => navigate("/chats")}>View All</button>
                                </span>
                            </div>
                            <div className="recent-conversations">
                                {recentlyUsed.map((char) => (
                                    <div
                                        key={char.id}
                                        className="conversation-card"
                                        onClick={() => navigate(`/chat?characterId=${char.id}`)}
                                    >
                                        <div className="conversation-card-image">
                                            {char.avatarImageId && (
                                                <img src={char.avatarImageId} alt={char.name} loading="lazy" />
                                            )}
                                        </div>
                                        <div className="conversation-card-body">
                                            <div className="conversation-card-title">{char.name}</div>
                                            <p className="conversation-card-text">
                                                {char.description || "No description yet."}
                                            </p>
                                            <div className="conversation-card-meta">
                                                <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 14 }}>schedule</span>
                                                Recently active
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {trending.length > 0 && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Discover Personas</h2>
                            </div>
                            <div className="discover-grid">
                                {trending.map((char) => (
                                    <div
                                        key={char.id}
                                        className="discover-card"
                                        onClick={() => navigate(`/characters/${char.id}`)}
                                    >
                                        <div
                                            className="discover-card-image"
                                            style={{
                                                backgroundImage: char.avatarImageId
                                                    ? `url(${char.avatarImageId})`
                                                    : "none",
                                            }}
                                        />
                                        <div className="discover-card-overlay" />
                                        <div className="favorite-btn" onClick={(e) => {
                                            e.stopPropagation();
                                            useAppStore.getState().toggleFavoriteCharacter(char.id);
                                        }}>
                                            <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>
                                                {discovery.favoriteCharacterIds.includes(char.id) ? "favorite" : "favorite_border"}
                                            </span>
                                        </div>
                                        <div className="discover-card-content">
                                            <div className="discover-card-tags">
                                                {char.tags.slice(0, 3).map((tag) => (
                                                    <span key={tag} className="discover-card-tag">{tag}</span>
                                                ))}
                                            </div>
                                            <h4 className="discover-card-title">{char.name}</h4>
                                            <p className="discover-card-description">{char.description || "An intriguing AI companion."}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {favorites.length > 0 && !showFavoritesOnly && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Favorites</h2>
                            </div>
                            <div className="character-grid">
                                {favorites.map(renderCard)}
                            </div>
                        </section>
                    )}

                    {recentImages.length > 0 && !showFavoritesOnly && !searchQuery && activeCategory === "All" && (
                        <section className="section">
                            <div className="section-header">
                                <h2 className="section-title">Shared Memories</h2>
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
