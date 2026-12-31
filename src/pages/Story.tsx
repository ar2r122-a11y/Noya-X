import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { useStoryStore, currentChapterOf } from "../lib/state/StoryStore";
import { useAppLang } from "../lib/shellStrings";
import { STORY_STRINGS } from "../lib/extraStrings";
import { isolateName } from "../lib/bidi";
import { genClass, useLocalizedText } from "../lib/localize";
import { arabicChapter, arabicPlace } from "../lib/seedStoryAr";
import "../styles/story.css";

export default function Story() {
    const navigate = useNavigate();
    const lang = useAppLang();
    const t = STORY_STRINGS[lang];
    const [searchParams, setSearchParams] = useSearchParams();
    const characters = useAppStore((s) => s.characters);
    const stories = useStoryStore((s) => s.stories);
    const ensureStory = useStoryStore((s) => s.ensureStory);
    const lt = useLocalizedText();

    const selectedId = searchParams.get("characterId") || characters[0]?.id || "";
    const character = characters.find((c) => c.id === selectedId) ?? null;
    const story = selectedId ? stories[selectedId] : undefined;

    useEffect(() => {
        if (character) ensureStory(character);
    }, [character?.id]);

    const chapter = useMemo(() => currentChapterOf(story), [story]);

    // What a chapter reads like in the language on screen: the blueprint has
    // authored Arabic, and anything the model wrote is translated once and cached.
    const readsAs = useMemo(() => {
        return (c: { id: string; title: string; hook: string; sceneTitle: string; sceneDescription: string; location: string }) => {
            const authored = lang === "ar" ? arabicChapter(character, c.id) : null;
            return {
                title: authored?.title ?? lt(c.title),
                hook: authored?.hook ?? lt(c.hook),
                sceneTitle: authored?.sceneTitle ?? lt(c.sceneTitle),
                sceneDescription: authored?.sceneDescription ?? lt(c.sceneDescription),
                location: lang === "ar" ? arabicPlace(c.location) : c.location,
            };
        };
    }, [lang, character, lt]);
    // the store titles a story "<name> story"; on an Arabic page that English
    // word sat inside an Arabic heading, so the Arabic title is used instead
    const heading = useMemo(() => {
        const name = character?.name ?? "";
        const generated = !story?.title || /\sstory$/i.test(story.title);
        // "<name> story" reads wrong in either language: English wants the
        // possessive, Arabic wants the word first. Both come from the strings.
        return generated ? t.fallbackTitle(name) : story?.title ?? t.fallbackTitle(name);
    }, [story?.title, character?.name, lang]);
    const done = story ? story.chapters.filter((c) => c.status === "done").length : 0;
    const total = story?.chapters.length ?? 0;
    const progress = total ? Math.round((done / total) * 100) : 0;

    if (!characters.length) {
        return (
            <div className="st" dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="st-empty">
                    <div className="st-empty-icon" aria-hidden="true"><span className="material-symbols-outlined">auto_stories</span></div>
                    <h2>{t.emptyTitle}</h2>
                    <p>{t.emptyBody}</p>
                    <button className="st-btn primary" onClick={() => navigate("/characters/create")}>
                        {t.emptyAction}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="st" dir={lang === "ar" ? "rtl" : "ltr"}>
            <header className="st-head">
                <div>
                    <div className="st-eyebrow">{t.eyebrow}</div>
                    <h1 className={lang === "ar" ? "" : "gen-text"}>{isolateName(heading, character?.name)}</h1>
                    <p className="st-sub">{t.sub}</p>
                </div>
                <div className="st-progress-card">
                    <div className="st-progress-label">
                        {t.chapterOf(chapter?.order ?? 1, total || 5)}
                    </div>
                    <div className="st-progress-bar"><span style={{ width: `${progress}%` }} /></div>
                    <div className="st-progress-meta">
                        {t.progressMeta(done, story?.turns ?? 0)}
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
                                    <span className={`st-badge ${c.status}`}>{t.status[c.status] ?? c.status}</span>
                                </div>
                                <h3 className={genClass(readsAs(c).title)}>{isolateName(readsAs(c).title, character?.name)}</h3>
                                <p className={c.status === "locked" ? "" : genClass(readsAs(c).hook)}>
                                    {c.status === "locked" ? t.opensAfter(c.unlockAtTurn) : isolateName(readsAs(c).hook, character?.name)}
                                </p>
                                {isCurrent && <span className="st-current-tag">{t.youAreHere}</span>}
                            </article>
                        );
                    })}
                </div>

                {chapter && (
                    <aside className="st-scene">
                        <div className="st-scene-eyebrow">{t.sceneEyebrow}</div>
                        <h2 className={genClass(readsAs(chapter).sceneTitle)}>{isolateName(readsAs(chapter).sceneTitle, character?.name)}</h2>
                        <p className={genClass(readsAs(chapter).sceneDescription)}>{isolateName(readsAs(chapter).sceneDescription, character?.name)}</p>
                        <dl className="st-scene-facts">
                            <div>
                                <dt>{t.location}</dt>
                                <dd className={genClass(readsAs(chapter).location)}>{isolateName(readsAs(chapter).location, character?.name)}</dd>
                            </div>
                            <div>
                                <dt>{t.missingPiece}</dt>
                                <dd className={genClass(readsAs(chapter).hook)}>{isolateName(readsAs(chapter).hook, character?.name)}</dd>
                            </div>
                        </dl>
                        <button className="st-btn primary" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(selectedId)}`)}>
                            {t.continueInChat}
                        </button>
                    </aside>
                )}
            </div>
        </div>
    );
}
