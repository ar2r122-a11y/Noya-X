import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { useStoryStore, currentChapterOf } from "../lib/state/StoryStore";
import "../styles/world.css";

/**
 * The place a character lives between conversations. It is built from the
 * character's own story: the same location, the chapters that already happened
 * and the one that is open now, so the world never disagrees with the story.
 */
export default function World() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const characters = useAppStore((s) => s.characters);
    const stories = useStoryStore((s) => s.stories);
    const ensureStory = useStoryStore((s) => s.ensureStory);

    const selectedId = searchParams.get("characterId") || characters[0]?.id || "";
    const character = characters.find((c) => c.id === selectedId) ?? null;
    const story = selectedId ? stories[selectedId] : undefined;
    const chapter = useMemo(() => currentChapterOf(story), [story]);

    useEffect(() => {
        if (character) ensureStory(character);
    }, [character?.id]);

    if (!characters.length) {
        return (
            <div className="wd">
                <div className="wd-empty">
                    <div className="wd-empty-icon">🌍</div>
                    <h2>No world yet</h2>
                    <p>A world appears when a character does. Create one and their place opens with the first chapter.</p>
                    <button className="wd-btn primary" onClick={() => navigate("/characters/create")}>Create a character</button>
                </div>
            </div>
        );
    }

    const place = chapter?.location ?? "Somewhere between two messages";
    const done = story ? story.chapters.filter((c) => c.status === "done") : [];
    const open = story ? story.chapters.filter((c) => c.status === "open") : [];
    const locked = story ? story.chapters.filter((c) => c.status === "locked") : [];

    return (
        <div className="wd">
            <header className="wd-head">
                <div>
                    <div className="wd-eyebrow">World</div>
                    <h1>{place}</h1>
                    <p className="wd-sub">
                        {character?.name ?? "They"} lives here between conversations. What happens in the story changes the
                        place, and the place is what they come back to.
                    </p>
                </div>
                <div className="wd-card">
                    <div className="wd-card-row"><span>Messages</span><strong>{story?.turns ?? 0}</strong></div>
                    <div className="wd-card-row"><span>Chapters done</span><strong>{done.length}</strong></div>
                    <div className="wd-card-row"><span>Chapters open</span><strong>{open.length}</strong></div>
                </div>
            </header>

            {characters.length > 1 && (
                <div className="wd-chars">
                    {characters.map((c) => (
                        <button
                            key={c.id}
                            className={`wd-char ${c.id === selectedId ? "active" : ""}`}
                            onClick={() => setSearchParams({ characterId: c.id })}
                        >
                            <span className="wd-char-avatar">
                                {c.avatarImageId ? <img src={c.avatarImageId} alt={c.name} /> : c.name.charAt(0)}
                            </span>
                            {c.name}
                        </button>
                    ))}
                </div>
            )}

            <div className="wd-body">
                <section className="wd-place">
                    <div className="wd-place-eyebrow">Right now</div>
                    <h2>{chapter?.sceneTitle ?? "An empty room"}</h2>
                    <p>{chapter?.sceneDescription ?? "Nothing has happened here yet. Send the first message and the place fills in."}</p>
                    {chapter && (
                        <button className="wd-btn primary" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(selectedId)}`)}>
                            Go to {character?.name ?? "them"}
                        </button>
                    )}
                </section>

                <section className="wd-timeline">
                    <h3>What this place has seen</h3>
                    {done.length === 0 && open.length === 0 && (
                        <p className="wd-muted">Nothing yet. The first chapter opens with your first message.</p>
                    )}
                    {done.map((c) => (
                        <article key={c.id} className="wd-moment done">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4>{c.title}</h4>
                                <p>{c.hook}</p>
                            </div>
                        </article>
                    ))}
                    {open.map((c) => (
                        <article key={c.id} className="wd-moment open">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4>{c.title} <span className="wd-now">now</span></h4>
                                <p>{c.hook}</p>
                            </div>
                        </article>
                    ))}
                    {locked.map((c) => (
                        <article key={c.id} className="wd-moment locked">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4>{c.title}</h4>
                                <p>Opens after {c.unlockAtTurn} messages.</p>
                            </div>
                        </article>
                    ))}
                </section>
            </div>
        </div>
    );
}
