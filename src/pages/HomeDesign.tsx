import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { readPersistedChat } from "../lib/state/ChatStore";
import { useAuthStore } from "../lib/state/AuthStore";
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

/** No picture: a designed gradient tile with the name's first letter. */
function Portrait({ name, size = "card" }: { name: string; size?: "card" | "hero" | "row" }) {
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

const DEMO = [
    { id: "d1", name: "Huda", line: "بتتكلم ببطء وبتاخد بالها من كل حاجة", badge: "For You" },
    { id: "d2", name: "Youssef", line: "بيردّ بجملة واحدة تقطع الشك", badge: "New" },
    { id: "d3", name: "Farida", line: "بتضحك بصوت عالي وبعدها تسكت", badge: null },
    { id: "d4", name: "Amine", line: "بيحب يسأل أسئلة مالهاش إجابة", badge: null },
];

const GROUPS = [
    {
        title: "شخصياتي",
        items: [
            { icon: "chat_bubble", label: "المحادثات", active: true },
            { icon: "groups", label: "الشخصيات", active: false },
            { icon: "auto_stories", label: "قصصي", active: false, children: ["Neon City", "The Long Night"] },
            { icon: "star", label: "المفضلة", active: false },
        ],
    },
    {
        title: "اكتشف",
        items: [
            { icon: "explore", label: "اكتشف شخصيات", active: false },
            { icon: "photo_library", label: "معرض الصور", active: false },
            { icon: "public", label: "العالم", active: false },
        ],
    },
    {
        title: "إعدادات",
        items: [
            { icon: "person", label: "الحساب", active: false },
            { icon: "settings", label: "الإعدادات", active: false },
        ],
    },
];

export default function HomeDesign() {
    const navigate = useNavigate();
    const [drawer, setDrawer] = useState(false);
    const characters = useAppStore((state) => state.characters);
    const user = useAuthStore((state) => state.user);
    const chat = readPersistedChat();

    const live = characters.slice(0, 4).map((character) => ({
        id: character.id,
        name: character.name,
        line: character.description,
        badge: character.createdAt && Date.now() - character.createdAt < 3 * 24 * 60 * 60 * 1000 ? "New" : null,
    }));
    const cards = [...live, ...DEMO].slice(0, 4);

    const last = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
    const featuredName = chat.characterName || cards[0]?.name || "Huda";
    const featuredLine = last?.content?.slice(0, 90) || "الكتاب اللي على الطاولة مش بتاعي. سيبه هناك.";
    const waiting = last ? "Waiting a day" : "Waiting a day";

    return (
        <div className="hd">
            <header className="hd-bar">
                <div className="hd-brand">
                    <Mark size={38} />
                    <span className="hd-wordmark">Noya X</span>
                </div>
                <div className="hd-actions">
                    <button className="hd-icon" aria-label="Menu" onClick={() => setDrawer(true)}>
                        <span className="material-symbols-outlined">menu</span>
                    </button>
                    <button className="hd-icon" aria-label="Search">
                        <span className="material-symbols-outlined">search</span>
                    </button>
                    <button className="hd-icon hd-icon-dot" aria-label="Notifications">
                        <span className="material-symbols-outlined">notifications</span>
                    </button>
                    <button className="hd-avatar" aria-label="Account">
                        {(user?.displayName || user?.email || "N").trim().charAt(0).toUpperCase()}
                    </button>
                </div>
            </header>

            <main className="hd-main">
                {/* The banner sells something real: the conversation that is waiting. */}
                <section className="hd-hero">
                    <div className="hd-hero-glow" aria-hidden="true" />
                    <div className="hd-hero-body">
                        <Portrait name={featuredName} size="hero" />
                        <div className="hd-hero-text">
                            <span className="hd-chip">{waiting}</span>
                            <h1>{featuredName}</h1>
                            <p>{featuredLine}</p>
                        </div>
                    </div>
                    <button className="hd-cta" onClick={() => navigate("/chat")}>
                        كمّل الكلام
                        <span className="material-symbols-outlined">arrow_forward</span>
                    </button>
                </section>

                <p className="hd-truth">
                    {cards.length} characters · 4 stories · 1 conversation waiting
                </p>

                <div className="hd-section-head">
                    <h2>شخصياتك</h2>
                    <button className="hd-link">الكل</button>
                </div>

                <section className="hd-grid">
                    {cards.map((card) => (
                        <article className="hd-card" key={card.id}>
                            <div className="hd-card-art">
                                <Portrait name={card.name} />
                                {card.badge && <span className="hd-badge">{card.badge}</span>}
                                <span className="hd-card-fade" aria-hidden="true" />
                                <h3 className="hd-card-name">{card.name}</h3>
                            </div>
                            <p className="hd-card-line">{card.line}</p>
                        </article>
                    ))}
                </section>

                <div className="hd-section-head">
                    <h2>مقترحة لك</h2>
                    <button className="hd-link">الكل</button>
                </div>
                <section className="hd-row">
                    {["Salma", "Omar", "Noura"].map((name) => (
                        <article className="hd-row-card" key={name}>
                            <Portrait name={name} size="row" />
                            <span>{name}</span>
                        </article>
                    ))}
                </section>

                <div className="hd-section-head">
                    <h2>قصص جديدة</h2>
                    <button className="hd-link">الكل</button>
                </div>
                <section className="hd-stories">
                    <article className="hd-story">
                        <span className="hd-story-tag">Chapter 3</span>
                        <h3>Neon City</h3>
                        <p>حريقة في الأرشيف، ووعد لسه ماتنفذش.</p>
                    </article>
                    <article className="hd-story">
                        <span className="hd-story-tag">New</span>
                        <h3>The Long Night</h3>
                        <p>ليلة واحدة تغيّر كل حاجة بينكم.</p>
                    </article>
                </section>
            </main>

            {drawer && (
                <>
                    <div className="hd-scrim" onClick={() => setDrawer(false)} />
                    <aside className="hd-drawer" role="dialog" aria-label="Menu" dir="rtl">
                        <div className="hd-drawer-head">
                            <Mark size={34} />
                            <span className="hd-wordmark">Noya X</span>
                            <button className="hd-drawer-close" aria-label="Close" onClick={() => setDrawer(false)}>
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <nav className="hd-drawer-nav">
                            {GROUPS.map((group) => (
                                <div className="hd-group" key={group.title}>
                                    <span className="hd-group-title">{group.title}</span>
                                    {group.items.map((item) => (
                                        <div key={item.label}>
                                            <button className={`hd-item ${item.active ? "active" : ""}`}>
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
                        <button className="hd-new">
                            <span className="material-symbols-outlined">add</span>
                            شخصية جديدة
                        </button>
                    </aside>
                </>
            )}
        </div>
    );
}
