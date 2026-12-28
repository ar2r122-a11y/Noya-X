import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { useStoryStore, currentChapterOf } from "../lib/state/StoryStore";
import "../styles/story.css";

const STATUS_LABEL: Record<string, string> = {
    open: "Open now",
    done: "Done",
    locked: "Locked",
};

export default function Story() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const characters = useAppStore((s) => s.characters);
    const stories = useStoryStore((s) => s.stories);
    const ensureStory = useStoryStore((s) => s.ensureStory);

    const selectedId = searchParams.get("characterId") || characters[0]?.id || "";
    const character = characters.find((c) => c.id === selectedId) ?? null;
    const story = selectedId ? stories[selectedId] : undefined;

    useEffect(() => {
        if (character) ensureStory(character);
    }, [character?.id]);

    const chapter = useMemo(() => currentChapterOf(story), [story]);
    const done = story ? story.chapters.filter((c) => c.status === "done").length : 0;
    const total = story?.chapters.length ?? 0;
    const progress = total ? Math.round((done / total) * 100) : 0;

    if (!characters.length) {
        return (
            <div className="st">
                <div className="st-empty">
                    <div className="st-empty-icon">📖</div>
                    <h2>No story yet</h2>
                    <p>A story starts the moment a character exists. Create one and the first chapter opens on its own.</p>
                    <button className="st-btn primary" onClick={() => navigate("/characters/create")}>
                        Create a character
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="st">
            <header className="st-head">
                <div>
                    <div className="st-eyebrow">Story</div>
                    <h1>{story?.title ?? `${character?.name ?? "Their"} story`}</h1>
                    <p className="st-sub">
                        Chapters open as the conversation moves. What is still missing is the reason to come back.
                    </p>
                </div>
                <div className="st-progress-card">
                    <div className="st-progress-label">
                        Chapter {chapter?.order ?? 1} of {total || 5}
                    </div>
                    <div className="st-progress-bar"><span style={{ width: `${progress}%` }} /></div>
                    <div className="st-progress-meta">
                        {done} done · {story?.turns ?? 0} messages
                    </div>
                </div>
            </header>

            {characters.length > 1 && (
                <div className="st-chars">
                    {characters.map((c) => (
                        <button
                            key={c.id}
                            className={`st-char ${c.id === selectedId ? "active" : ""}`}
                            onClick={() => setSearchParams({ characterId: c.id })}
                        >
                            <span className="st-char-avatar">
                                {c.avatarImageId ? <img src={c.avatarImageId} alt={c.name} /> : c.name.charAt(0)}
                            </span>
                            {c.name}
                        </button>
                    ))}
                </div>
            )}

            <div className="st-body">
                <div className="st-chapters">
                    {(story?.chapters ?? []).map((c) => {
                        const isCurrent = c.id === story?.currentChapterId;
                        return (
                            <article key={c.id} className={`st-chapter ${c.status} ${isCurrent ? "current" : ""}`}>
                                <div className="st-chapter-top">
                                    <span className="st-chapter-num">{c.order}</span>
                                    <span className={`st-badge ${c.status}`}>{STATUS_LABEL[c.status] ?? c.status}</span>
                                </div>
                                <h3>{c.title}</h3>
                                <p>{c.status === "locked" ? `Opens after ${c.unlockAtTurn} messages.` : c.hook}</p>
                                {isCurrent && <span className="st-current-tag">You are here</span>}
                            </article>
                        );
                    })}
                </div>

                {chapter && (
                    <aside className="st-scene">
                        <div className="st-scene-eyebrow">Current scene</div>
                        <h2>{chapter.sceneTitle}</h2>
                        <p>{chapter.sceneDescription}</p>
                        <dl className="st-scene-facts">
                            <div>
                                <dt>Location</dt>
                                <dd>{chapter.location}</dd>
                            </div>
                            <div>
                                <dt>Missing piece</dt>
                                <dd>{chapter.hook}</dd>
                            </div>
                        </dl>
                        <button className="st-btn primary" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(selectedId)}`)}>
                            Continue in chat
                        </button>
                    </aside>
                )}
            </div>
        </div>
    );
}
