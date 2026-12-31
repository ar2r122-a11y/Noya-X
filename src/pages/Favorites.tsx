import { useCharacterDiscovery } from "../lib/hooks/useCharacterDiscovery";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { BROWSE_STRINGS } from "../lib/browseStrings";
import { useAppLang } from "../lib/shellStrings";

export default function Favorites() {
    const lang = useAppLang();
    const copy = BROWSE_STRINGS[lang];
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
        <div className="page" dir={lang === "ar" ? "rtl" : "ltr"}>
            <nav className="navbar">
                <button className="secondary nav-back" onClick={() => window.history.back()}>
                    {lang === "ar" ? (
                        <>
                            <span aria-hidden="true">→</span> {copy.back}
                        </>
                    ) : (
                        <>
                            <span aria-hidden="true">←</span> {copy.back}
                        </>
                    )}
                </button>
                <h1>{lang === "ar" ? "المفضلة" : "Favorites"}</h1>
            </nav>

            <div className="content">
                <div className="discover-controls">
                    <div className="search-container">
                        <div className="search-bar">
                            <span className="search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                placeholder={lang === "ar" ? "ابحث بالاسم أو الوصف أو الوسوم" : "Search favorites by name, description, or tags..."}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                dir="auto"
                                aria-label={lang === "ar" ? "ابحث في المفضلة" : "Search favorites"}
                            />
                            {searchQuery && (
                                <button
                                    className="search-clear"
                                    onClick={() => setSearchQuery("")}
                                    aria-label={lang === "ar" ? "امسح البحث" : "Clear search"}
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
                                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                                aria-label="Sort favorites"
                            >
                                <option value="newest">{copy.sort.newest}</option>
                                <option value="oldest">{copy.sort.oldest}</option>
                                <option value="name-asc">{copy.sort["name-asc"]}</option>
                                <option value="name-desc">{copy.sort["name-desc"]}</option>
                                <option value="favorites">{copy.sort.favorites}</option>
                            </select>
                        </div>
                    </div>

                    {hasActiveFilters && filteredCharacters.length > 0 && (
                        <div className="clear-filters-row">
                            <button className="text-btn" onClick={clearAllFilters}>
                                {copy.clearAll}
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
                        <p>{copy.loading}</p>
                    </div>
                )}

                {!isFreshLoading && discovery.characters.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true"><span className="material-symbols-outlined">star</span></div>
                        <h2>{copy.emptyTitle}</h2>
                        <p>{copy.emptyBody}</p>
                        <button className="primary" onClick={() => navigate("/characters/create")}>
                            {lang === "ar" ? "اعمل شخصية" : "Create Character"}
                        </button>
                    </div>
                )}

                {!isFreshLoading && discovery.characters.length > 0 && filteredCharacters.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true"><span className="material-symbols-outlined">heart_broken</span></div>
                        <h2>{lang === "ar" ? "مفيش مفضلة لسه" : "No favorites yet"}</h2>
                        <p>{lang === "ar" ? "الشخصيات اللي تحطها في المفضلة هتظهر هنا." : "Characters you favorite will appear here."}</p>
                        {hasActiveFilters && (
                            <button className="primary" onClick={clearAllFilters}>
                                {copy.clearAll}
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
