import { useNarrowScreen } from "../lib/useNarrowScreen";
import { useCharacterDiscovery, SortOption } from "../lib/hooks/useCharacterDiscovery";
import ConceptCompanions from "../components/features/ConceptCompanions";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { BROWSE_STRINGS } from "../lib/browseStrings";
import { useAppLang } from "../lib/shellStrings";
import "../styles/browse-design.css";

export default function Discover() {
    const lang = useAppLang();
    const copy = BROWSE_STRINGS[lang];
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
        <div className="discover-page" dir={lang === "ar" ? "rtl" : "ltr"}>
            <section className="discover-hero">
                <div className="discover-header">
                    <h1 className="discover-title">{copy.discoverTitle}</h1>
                    <p className="discover-subtitle">{copy.discoverSub}</p>
                </div>

                <div className="discover-controls">
                    <div className="search-container">
                        <div className="search-bar">
                            <span className="search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                placeholder={narrow ? copy.searchShort : copy.searchLong}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                dir="auto"
                                aria-label={copy.searchShort}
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
                                    key={copy.categories[cat] ?? cat}
                                    className={clsx("category-chip", { active: activeCategory === cat })}
                                    onClick={() => setActiveCategory(cat)}
                                >
                                    {copy.categories[cat] ?? cat}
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
                                <span>{copy.favoritesOnly}</span>
                            </label>

                            <select
                                className="sort-select"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                aria-label={copy.sortLabel}
                            >
                                <option value="newest">{copy.sort.newest}</option>
                                <option value="oldest">{copy.sort.oldest}</option>
                                <option value="name-asc">{copy.sort["name-asc"]}</option>
                                <option value="name-desc">{copy.sort["name-desc"]}</option>
                                <option value="favorites">{copy.sort.favorites}</option>
                            </select>
                        </div>
                    </div>

                    {hasActiveFilters && (
                        <div className="clear-filters-row">
                            <button className="text-btn" onClick={clearAllFilters}>
                                {copy.clearAll}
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
                            {copy.retry}
                        </button>
                    </div>
                </section>
            )}

            {isFreshLoading && (
                <section className="section">
                    <div className="loading-state">
                        <div className="spinner" />
                        <p>{copy.loading}</p>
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
                        <h2>{copy.noResults}</h2>
                        <p>{copy.noResultsBody}</p>
                        {hasActiveFilters && (
                            <button className="primary" onClick={clearAllFilters}>
                                {copy.clearAll}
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
                        <span className="section-count">
                            {copy.results(filteredCharacters.length)}
                        </span>
                    </div>
                    <div className="character-grid">
                        {filteredCharacters.map(renderCard)}
                    </div>
                </section>
            )}
        </div>
    );
}
