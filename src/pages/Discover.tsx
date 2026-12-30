import { useNarrowScreen } from "../lib/useNarrowScreen";
import { useCharacterDiscovery, SortOption } from "../lib/hooks/useCharacterDiscovery";
import ConceptCompanions from "../components/features/ConceptCompanions";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";

export default function Discover() {
    const narrow = useNarrowScreen();
    const navigate = useNavigate();
    const discovery = useCharacterDiscovery();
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
        characters,
        CATEGORIES,
    } = discovery;

    return (
        <div className="discover-page">
            <section className="discover-hero">
                <div className="discover-header">
                    <h1 className="discover-title">Discover</h1>
                    <p className="discover-subtitle">Find your perfect AI companion</p>
                </div>

                <div className="discover-controls">
                    <div className="search-container">
                        <div className="search-bar">
                            <span className="search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                placeholder={narrow ? "Search characters" : "Search characters by name, description, or tags..."}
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
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                aria-label="Sort characters"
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
            </section>

            {engineError && filteredCharacters.length === 0 && (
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

            {!isFreshLoading && filteredCharacters.length === 0 && characters.length === 0 && (
                <section className="section">
                    <div className="section-header">
                        <h2 className="section-title">Start with a concept</h2>
                        <span className="section-count">Concept companions</span>
                    </div>
                    <p className="discover-empty-note">
                        Nothing on your account yet. These are concept characters built in the
                        Noya X creator; make your own and it shows up here.
                    </p>
                    <ConceptCompanions />
                    <div className="discover-empty-actions">
                        <button className="primary" onClick={() => navigate("/characters/create")}>
                            Create your own
                        </button>
                    </div>
                </section>
            )}

            {!isFreshLoading && filteredCharacters.length === 0 && characters.length > 0 && (
                <section className="section">
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">🔍</div>
                        <h2>No characters found</h2>
                        <p>Try adjusting your search or filters.</p>
                        {hasActiveFilters && (
                            <button className="primary" onClick={clearAllFilters}>
                                Clear Filters
                            </button>
                        )}
                    </div>
                </section>
            )}

            {!isFreshLoading && filteredCharacters.length > 0 && (
                <section className="section">
                    <div className="section-header">
                        <h2 className="section-title">
                            {hasActiveFilters ? "Matching Characters" : "All Characters"}
                        </h2>
                        <span className="section-count">{filteredCharacters.length} results</span>
                    </div>
                    <div className="character-grid">
                        {filteredCharacters.map(renderCard)}
                    </div>
                </section>
            )}
        </div>
    );
}
