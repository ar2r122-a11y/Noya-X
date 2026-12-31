/**
 * The two browsing pages - Characters and Discover - in both languages.
 * English is the app's own language; Arabic is the variant behind the switch.
 */
export type Lang = "en" | "ar";

export interface BrowseStrings {
    back: string;
    charactersTitle: string;
    charactersSub: string;
    discoverTitle: string;
    discoverSub: string;
    searchShort: string;
    searchLong: string;
    favoritesOnly: string;
    sortLabel: string;
    sort: Record<string, string>;
    clearAll: string;
    loading: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    noResults: string;
    noResultsBody: string;
    retry: string;
    chat: string;
    categories: Record<string, string>;
    results: (n: number) => string;
    allCharacters: string;
    matching: string;
}

export const BROWSE_STRINGS: Record<Lang, BrowseStrings> = {
    en: {
        back: "Back",
        charactersTitle: "Characters",
        charactersSub: "Everyone you have made, and everyone you can meet.",
        discoverTitle: "Discover",
        discoverSub: "Find your perfect AI companion",
        searchShort: "Search characters",
        searchLong: "Search characters by name, description, or tags...",
        favoritesOnly: "Favorites only",
        sortLabel: "Sort characters",
        sort: {
            newest: "Newest",
            oldest: "Oldest",
            "name-asc": "Name A-Z",
            "name-desc": "Name Z-A",
            favorites: "Most Favorited",
        },
        clearAll: "Clear all filters",
        loading: "Loading characters…",
        emptyTitle: "No characters yet",
        emptyBody: "Create your first character to start building your collection.",
        emptyCta: "Create character",
        noResults: "No characters found",
        noResultsBody: "Try adjusting your search or filters.",
        retry: "Retry",
        chat: "Chat",
        results: (n) => `${n} ${n === 1 ? "result" : "results"}`,
        allCharacters: "All Characters",
        matching: "Matching Characters",
        categories: { All: "All", Fantasy: "Fantasy", Romance: "Romance", "Sci-Fi": "Sci-Fi", Mystery: "Mystery", Comedy: "Comedy", Drama: "Drama", Action: "Action" },
    },
    ar: {
        back: "رجوع",
        charactersTitle: "الشخصيات",
        charactersSub: "كل اللي عملتهم، وكل اللي تقدر تقابلهم.",
        discoverTitle: "اكتشف",
        discoverSub: "لاقي الشخصية اللي تناسبك",
        searchShort: "ابحث في الشخصيات",
        searchLong: "ابحث بالاسم أو الوصف أو الوسوم...",
        favoritesOnly: "المفضلة بس",
        sortLabel: "ترتيب الشخصيات",
        sort: {
            newest: "الأحدث",
            oldest: "الأقدم",
            "name-asc": "الاسم أ-ي",
            "name-desc": "الاسم ي-أ",
            favorites: "الأكثر مفضلة",
        },
        clearAll: "شيل كل الفلاتر",
        loading: "بنحمّل الشخصيات…",
        emptyTitle: "لسه مفيش شخصيات",
        emptyBody: "اعمل أول شخصية تبدأ بيها مجموعتك.",
        emptyCta: "اعمل شخصية",
        noResults: "مفيش نتايج",
        noResultsBody: "جرّب تغيّر البحث أو الفلاتر.",
        retry: "جرّب تاني",
        chat: "اتكلم",
        results: (n) => (n === 1 ? "نتيجة واحدة" : `${n} نتائج`),
        allCharacters: "كل الشخصيات",
        matching: "الشخصيات المطابقة",
        categories: { All: "الكل", Fantasy: "فانتازيا", Romance: "رومانسي", "Sci-Fi": "خيال علمي", Mystery: "غموض", Comedy: "كوميدي", Drama: "دراما", Action: "أكشن" },
    },
};
