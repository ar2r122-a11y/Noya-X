import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { readPersistedChat } from "../lib/state/ChatStore";
import { useAuthStore } from "../lib/state/AuthStore";
import { useStoryStore } from "../lib/state/StoryStore";
import { dirFor, langFrom, num, STRINGS } from "../lib/designStrings";
import "../styles/home-design.css";

/** The neon mark: one SVG, no raster image, works at any size. */
function Mark({ size = 44 }: { size?: number }) {
    return (
        <span className="hd-mark" style={{ width: size, height: size }} aria-hidden="true">
            <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
                <defs>
                    <linearGradient id="hd-mark-grad" x1="8" y1="6" x2="40" y2="44" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#c4b5fd" />
                        <stop offset="0.55" stopColor="#8b5cf6" />
                        <stop offset="1" stopColor="#2563eb" />
                    </linearGradient>
                    <filter id="hd-mark-glow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="2.6" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>
                <path
                    d="M24 4.5c1.6 7.6 4.9 11.2 12.4 13.1 1.1.3 1.1 1.5 0 1.8C28.9 21.3 25.6 25 24 32.6c-.2 1.1-1.4 1.1-1.6 0-1.6-7.6-4.9-11.3-12.4-13.2-1.1-.3-1.1-1.5 0-1.8C17.5 15.7 20.8 12.1 22.4 4.5c.2-1.1 1.4-1.1 1.6 0Z"
                    fill="url(#hd-mark-grad)"
                    filter="url(#hd-mark-glow)"
                />
                <circle cx="35.5" cy="33.5" r="3.2" fill="url(#hd-mark-grad)" filter="url(#hd-mark-glow)" />
            </svg>
        </span>
    );
}

/** A picture when there is one, a designed gradient tile with the letter when there is not. */
function Portrait({ name, size = "card", src }: { name: string; size?: "card" | "hero" | "row"; src?: string | null }) {
    if (src) {
        return (
            <div className={`hd-portrait hd-portrait-${size} hd-portrait-photo`}>
                <img src={src} alt="" loading="lazy" />
            </div>
        );
    }
    return <PortraitTile name={name} size={size} />;
}

function PortraitTile({ name, size = "card" }: { name: string; size?: "card" | "hero" | "row" }) {
    const palettes = [
        ["#7c3aed", "#2563eb"],
        ["#db2777", "#7c3aed"],
        ["#0ea5e9", "#22d3ee"],
        ["#f59e0b", "#db2777"],
        ["#22c55e", "#0ea5e9"],
        ["#a855f7", "#f43f5e"],
    ];
    const hash = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    const [from, to] = palettes[hash % palettes.length];
    return (
        <div className={`hd-portrait hd-portrait-${size}`} style={{ background: `linear-gradient(150deg, ${from}, ${to})` }}>
            <span className="hd-portrait-letter">{name.trim().charAt(0).toUpperCase()}</span>
            <span className="hd-portrait-grain" aria-hidden="true" />
        </div>
    );
}

/**
 * The faces the app shows before anyone has made a character. The same three,
 * with the same pictures, as the way in - one app, one cast.
 */
const CAST = [
    { id: "cast-huda", name: "Huda", img: "/media/cc/cc-look-warm.jpg" },
    { id: "cast-layla", name: "Layla", img: "/media/cc/cc-origin-east.jpg" },
    { id: "cast-farida", name: "Farida", img: "/media/cc/cc-look-mysterious.jpg" },
];

export default function HomeDesign() {
    const navigate = useNavigate();
    const [drawer, setDrawer] = useState(false);
    const lang = langFrom(window.location.search) === "ar" || (window.location.search === "" && localStorage.getItem("noya-lang") === "ar") ? "ar" : "en";
    const t = STRINGS[lang];
    const dir = dirFor(lang);
    const groups = [
        {
            title: t.groups.characters,
            items: [
                { icon: "chat_bubble", label: t.items.chats, active: true, to: "/chats", children: null as string[] | null },
                { icon: "groups", label: t.items.characters, active: false, to: "/characters", children: null },
                { icon: "auto_stories", label: t.items.stories, active: false, to: "/story", children: [t.storyOne.title, t.storyTwo.title] },
                { icon: "star", label: t.items.favorites, active: false, to: "/favorites", children: null },
            ],
        },
        {
            title: t.groups.discover,
            items: [
                { icon: "explore", label: t.items.discoverCharacters, active: false, to: "/discover", children: null },
                { icon: "photo_library", label: t.items.gallery, active: false, to: "/gallery", children: null },
                { icon: "public", label: t.items.world, active: false, to: "/world", children: null },
            ],
        },
        {
            title: t.groups.settings,
            items: [
                { icon: "person", label: t.items.account, active: false, to: "/settings", children: null },
                { icon: "settings", label: t.items.settings, active: false, to: "/settings", children: null },
            ],
        },
    ];
    const characters = useAppStore((state) => state.characters);
    const user = useAuthStore((state) => state.user);
    const chat = readPersistedChat();
    const storyCount = useStoryStore((state) => Object.keys(state.stories ?? {}).length);

    const live = characters.slice(0, 4).map((character) => ({
        id: character.id,
        name: character.name,
        line: character.description,
        img: character.avatarImageId || null,
        badge: character.createdAt && Date.now() - character.createdAt < 3 * 24 * 60 * 60 * 1000 ? "new" : null,
    }));
    // What the page counts is what the page shows.
    const cards = live;
    const cast = CAST.map((entry) => ({ ...entry, line: t.seed[entry.name] ?? "", label: t.castNames[entry.name] ?? entry.name }));
    const waiting = Boolean(chat.messages && chat.messages.length);
    // The two starter stories are on screen when the user has none of their own,
    // so the counter says what is on screen, not what is in storage.
    const shownStories = storyCount > 0 ? storyCount : 2;

    const last = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
    const featured = cards[0] ?? null;
    const featuredName = featured?.name ?? cast[0].name;
    const featuredLine = last?.content?.slice(0, 90) || featured?.line || t.heroFallback;

    return (
        <div className="hd" dir={dir} lang={lang}>
            <header className="hd-bar">
                <div className="hd-brand">
                    <Mark size={38} />
                    <span className="hd-wordmark">Noya X</span>
                </div>
                <div className="hd-actions">
                    <button className="hd-icon" aria-label={t.menu} onClick={() => setDrawer(true)}>
                        <span className="material-symbols-outlined">menu</span>
                    </button>
                    <button className="hd-icon" aria-label={t.search}>
                        <span className="material-symbols-outlined">search</span>
                    </button>
                    <button className="hd-icon hd-icon-dot" aria-label={t.notifications}>
                        <span className="material-symbols-outlined">notifications</span>
                    </button>
                    <button className="hd-avatar" aria-label={t.account}>
                        {(user?.displayName || user?.email || "N").trim().charAt(0).toUpperCase()}
                    </button>
                </div>
            </header>

            <main className="hd-main">
                {/* The banner sells something real: the conversation that is waiting. */}
                <section className="hd-hero">
                    <div className="hd-hero-glow" aria-hidden="true" />
                    <div className="hd-hero-body">
                        <Portrait name={featuredName} size="hero" src={featured?.img ?? cast[0].img} />
                        <div className="hd-hero-text">
                            {/* Only claim a conversation is waiting when one is. */}
                            {chat.messages && chat.messages.length > 0 && <span className="hd-chip">{t.waiting}</span>}
                            <h1>{featuredName}</h1>
                            <p>{featuredLine}</p>
                        </div>
                    </div>
                    <button
                        className="hd-cta"
                        onClick={() =>
                            navigate(
                                chat.characterId && waiting
                                    ? `/chat?characterId=${encodeURIComponent(chat.characterId)}`
                                    : featured
                                      ? `/chat?characterId=${encodeURIComponent(featured.id)}`
                                      : "/characters/create"
                            )
                        }
                    >
                        {featured ? t.continueChat : t.startCharacter}
                        <span className="material-symbols-outlined">{dir === "rtl" ? "arrow_back" : "arrow_forward"}</span>
                    </button>
                </section>

                <p className="hd-truth">
                    {[
                        `${num(cards.length, lang)} ${t.characters}`,
                        `${num(shownStories, lang)} ${t.stories}`,
                        waiting ? t.conversations : t.nothingWaiting,
                    ].join(t.countSeparator)}
                </p>

                <div className="hd-section-head">
                    <h2>{t.yourCharacters}</h2>
                    <button className="hd-link">{t.all}</button>
                </div>

                <section className="hd-grid">
                    {cards.length === 0 && (
                        <button className="hd-empty" onClick={() => navigate("/characters/create")}>
                            <span className="material-symbols-outlined" aria-hidden="true">add</span>
                            {t.emptyCharacters}
                        </button>
                    )}
                    {cards.map((card) => (
                        <article
                            className="hd-card"
                            key={card.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate(live.some((c) => c.id === card.id) ? `/chat?characterId=${encodeURIComponent(card.id)}` : "/characters/create")}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") navigate(live.some((c) => c.id === card.id) ? `/chat?characterId=${encodeURIComponent(card.id)}` : "/characters/create");
                            }}
                        >
                            <div className="hd-card-art">
                                <Portrait name={card.name} />
                                {card.badge && (
                                    <span className="hd-badge">{card.badge === "forYou" ? t.badgeForYou : t.badgeNew}</span>
                                )}
                                <span className="hd-card-fade" aria-hidden="true" />
                                <h3 className="hd-card-name">{card.name}</h3>
                            </div>
                            <p className="hd-card-line">{card.line}</p>
                        </article>
                    ))}
                </section>

                <div className="hd-section-head">
                    <h2>{t.suggested}</h2>
                    <button className="hd-link">{t.all}</button>
                </div>
                <section className="hd-row">
                    {cast.map((face) => (
                        <article
                            className="hd-row-card"
                            key={face.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate("/characters/create")}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") navigate("/characters/create");
                            }}
                        >
                            <Portrait name={face.name} size="row" src={face.img} />
                            <span>{face.label}</span>
                        </article>
                    ))}
                </section>

                <div className="hd-section-head">
                    <h2>{t.newStories}</h2>
                    <button className="hd-link">{t.all}</button>
                </div>
                <section className="hd-stories">
                    <article className="hd-story">
                        <span className="hd-story-tag">{t.storyOne.tag}</span>
                        <h3>{t.storyOne.title}</h3>
                        <p>{t.storyOne.line}</p>
                    </article>
                    <article className="hd-story">
                        <span className="hd-story-tag">{t.storyTwo.tag}</span>
                        <h3>{t.storyTwo.title}</h3>
                        <p>{t.storyTwo.line}</p>
                    </article>
                </section>
            </main>

            {drawer && (
                <>
                    <div className="hd-scrim" onClick={() => setDrawer(false)} />
                    <aside className="hd-drawer" role="dialog" aria-label={t.menu}>
                        <div className="hd-drawer-head">
                            <Mark size={34} />
                            <span className="hd-wordmark">Noya X</span>
                            <button className="hd-drawer-close" aria-label={t.close} onClick={() => setDrawer(false)}>
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <nav className="hd-drawer-nav">
                            {groups.map((group) => (
                                <div className="hd-group" key={group.title}>
                                    <span className="hd-group-title">{group.title}</span>
                                    {group.items.map((item) => (
                                        <div key={item.label}>
                                            <button
                                                className={`hd-item ${item.active ? "active" : ""}`}
                                                onClick={() => {
                                                    const target = (item as { to?: string }).to;
                                                    if (target) {
                                                        setDrawer(false);
                                                        navigate(target);
                                                    }
                                                }}
                                            >
                                                <span className="material-symbols-outlined">{item.icon}</span>
                                                <span>{item.label}</span>
                                                {"children" in item && item.children ? (
                                                    <span className="material-symbols-outlined hd-chevron">expand_more</span>
                                                ) : null}
                                            </button>
                                            {"children" in item && item.children ? (
                                                <div className="hd-sub">
                                                    {item.children.map((child) => (
                                                        <span key={child}>{child}</span>
                                                    ))}
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </nav>
                        <button className="hd-new" onClick={() => { setDrawer(false); navigate("/characters/create"); }}>
                            <span className="material-symbols-outlined">add</span>
                            {t.newCharacter}
                        </button>
                    </aside>
                </>
            )}
        </div>
    );
}
