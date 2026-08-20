import { useCharacterDiscovery } from "../lib/hooks/useCharacterDiscovery";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";

export default function Favorites() {
    const navigate = useNavigate();
    const discovery = useCharacterDiscovery({ showFavoritesByDefault: true });
    const {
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
        hasActiveFilters,
        clearAllFilters,
        renderCard,
        CATEGORIES,
        setError,
    } = discovery;

    return (
        <div className="page">
            <nav className="navbar">
                <button className="secondary" onClick={() => window.history.back()}>
                    ← Back
                </button>
                <h1>Favorites</h1>
            </nav>

            <div className="content">
                <div className="discover-controls">
                    <div className="search-container">
                        <div className="search-bar">
                            <span className="search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                placeholder="Search favorites by name, description, or tags..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                dir="auto"
                                aria-label="Search favorites"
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

                    <div className="filter-bar">
                        <div className="category-filters">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat}
                                    className={clsx("category-chip", { active: activeCategory === cat })}
                                    onClick={() => setActiveCategory(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        <div className="discover-actions">
                            <label className="favorites-toggle">
                                <input
                                    type="checkbox"
                                    checked={showFavoritesOnly}
                                    onChange={(e) => setShowFavoritesOnly(e.target.checked)}
                                />
                                <span>Favorites only</span>
                            </label>

                            <select
                                className="sort-select"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                                aria-label="Sort favorites"
                            >
                                <option value="newest">Newest</option>
                                <option value="oldest">Oldest</option>
                                <option value="name-asc">Name A-Z</option>
                                <option value="name-desc">Name Z-A</option>
                                <option value="favorites">Most Favorited</option>
                            </select>
                        </div>
                    </div>

                    {hasActiveFilters && (
                        <div className="clear-filters-row">
                            <button className="text-btn" onClick={clearAllFilters}>
                                Clear all filters
                            </button>
                        </div>
                    )}
                </div>

                {engineError && filteredCharacters.length === 0 && (
                    <div className="error-state">
                        <span className="error-icon" aria-hidden="true">⚠️</span>
                        <p className="error-message">{engineError}</p>
                        <button className="primary" onClick={() => window.location.reload()}>
                            Retry
                        </button>
                    </div>
                )}

                {isFreshLoading && (
                    <div className="loading-state">
                        <div className="spinner" />
                        <p>Loading favorites…</p>
                    </div>
                )}

                {!isFreshLoading && discovery.characters.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">⭐</div>
                        <h2>No characters yet</h2>
                        <p>Create your first character to start building your collection.</p>
                        <button className="primary" onClick={() => navigate("/characters/create")}>
                            Create Character
                        </button>
                    </div>
                )}

                {!isFreshLoading && discovery.characters.length > 0 && filteredCharacters.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">💔</div>
                        <h2>No favorites yet</h2>
                        <p>Characters you favorite will appear here.</p>
                        {hasActiveFilters && (
                            <button className="primary" onClick={clearAllFilters}>
                                Clear Filters
                            </button>
                        )}
                    </div>
                )}

                {!isFreshLoading && filteredCharacters.length > 0 && (
                    <div className="character-grid">
                        {filteredCharacters.map(renderCard)}
                    </div>
                )}

                {engineError && discovery.characters.length > 0 && (
                    <div className="error-banner-fixed">
                        <span>{engineError}</span>
                        <button className="error-dismiss" onClick={() => setError(null)}>×</button>
                    </div>
                )}
            </div>
        </div>
    );
}
