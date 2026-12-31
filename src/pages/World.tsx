import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { useStoryStore, currentChapterOf } from "../lib/state/StoryStore";
import { currentPlaceOf, useWorldStore } from "../lib/state/WorldStore";
import {
    advanceWorldTime,
    initializeWorld,
    moveCharacterInWorld,
    readWorldState,
    registerWorldPlace,
    setWorldFact,
} from "../lib/engine/WorldWriter";
import { useAppLang } from "../lib/shellStrings";
import { WORLD_STRINGS } from "../lib/extraStrings";
import { isolateName } from "../lib/bidi";
import { genClass, useLocalizedText } from "../lib/localize";
import { arabicChapter, arabicPlaceOrNull, arabicWorldName } from "../lib/seedStoryAr";
import "../styles/world.css";

/**
 * The place a character lives between conversations. It starts from the
 * character's own story and is then written down for real: the world engine
 * gets the name, the description, the current place and the clock, and this
 * page shows whether each write landed.
 */
export default function World() {
    const navigate = useNavigate();
    const lang = useAppLang();
    const t = WORLD_STRINGS[lang];
    const [searchParams, setSearchParams] = useSearchParams();
    const characters = useAppStore((s) => s.characters);
    const stories = useStoryStore((s) => s.stories);
    const ensureStory = useStoryStore((s) => s.ensureStory);

    const worlds = useWorldStore((s) => s.worlds);
    const ensureWorld = useWorldStore((s) => s.ensureWorld);
    const updateWorld = useWorldStore((s) => s.updateWorld);
    const addPlace = useWorldStore((s) => s.addPlace);
    const setCurrentPlace = useWorldStore((s) => s.setCurrentPlace);
    const removePlace = useWorldStore((s) => s.removePlace);
    const setEngineState = useWorldStore((s) => s.setEngineState);

    const selectedId = searchParams.get("characterId") || characters[0]?.id || "";
    const character = characters.find((c) => c.id === selectedId) ?? null;
    const story = selectedId ? stories[selectedId] : undefined;
    const chapter = useMemo(() => currentChapterOf(story), [story]);
    const world = selectedId ? worlds[selectedId] : undefined;

    const lt = useLocalizedText();

    // The world's name and description are editable fields, so only the values
    // that are still what the app put there get an Arabic twin. Anything the
    // person typed stays exactly as they typed it, in both languages.
    const derivedName = chapter?.location ? `${chapter.location}` : `${character?.name ?? ""}'s place`;
    const seedDescription = chapter?.sceneDescription ?? character?.description ?? "";
    const nameIsOurs = world?.name === derivedName;
    const descriptionIsOurs = world?.description === seedDescription;
    const shownName = world
        ? lang === "ar" && nameIsOurs
            ? arabicWorldName(world.name) ?? arabicPlaceOrNull(world.name) ?? lt(world.name)
            : world.name
        : "";
    const shownDescription = world
        ? lang === "ar" && descriptionIsOurs
            ? arabicChapter(character, chapter?.id ?? "")?.sceneDescription ?? lt(world.description)
            : world.description
        : "";

    // What a chapter reads like in the language on screen: authored Arabic for the
    // blueprint, and a cached translation for anything the model wrote.
    const readsAs = (c: { id: string; title: string; hook: string; sceneTitle: string; sceneDescription: string; location: string }) => {
        const authored = lang === "ar" ? arabicChapter(character, c.id) : null;
        return {
            title: authored?.title ?? lt(c.title),
            hook: authored?.hook ?? lt(c.hook),
            sceneTitle: authored?.sceneTitle ?? lt(c.sceneTitle),
            sceneDescription: authored?.sceneDescription ?? lt(c.sceneDescription),
            location: lang === "ar" ? arabicPlaceOrNull(c.location) ?? lt(c.location) : c.location,
        };
    };

    // A place the world opened on its own carries the blueprint's location, so it
    // reads in Arabic without a translation call; a place someone added goes
    // through the cache instead.
    const placeText = (text: string | undefined) => (lang === "ar" ? arabicPlaceOrNull(text) ?? lt(text) : text ?? "");

    const [placeName, setPlaceName] = useState("");
    const [placeDescription, setPlaceDescription] = useState("");
    const [status, setStatus] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!character) return;
        ensureStory(character);
        ensureWorld(character.id, {
            name: chapter?.location ? `${chapter.location}` : `${character.name}'s place`,
            description: chapter?.sceneDescription ?? character.description ?? "",
            place: chapter?.location ?? undefined,
        });
    }, [character?.id]);

    // Show what the engine actually holds for this world, not what we hope it holds.
    useEffect(() => {
        if (!world?.worldId) return;
        let cancelled = false;
        void readWorldState(world.worldId).then((state) => {
            if (!cancelled) setEngineState(selectedId, state);
        });
        return () => {
            cancelled = true;
        };
    }, [world?.worldId, world?.updatedAt]);

    if (!characters.length) {
        return (
            <div className="wd" dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="wd-empty">
                    <div className="wd-empty-icon" aria-hidden="true"><span className="material-symbols-outlined">public</span></div>
                    <h2>{t.emptyTitle}</h2>
                    <p>{t.emptyBody}</p>
                    <button className="wd-btn primary" onClick={() => navigate("/characters/create")}>
                        {t.emptyAction}
                    </button>
                </div>
            </div>
        );
    }

    if (!world) {
        return (
            <div className="wd" dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="wd-empty">
                    <h2>{t.opening}</h2>
                </div>
            </div>
        );
    }

    const place = currentPlaceOf(world);

    // The read-only "right now" block follows the language on screen.
    const nowTitle = place ? placeText(place.name) : chapter ? readsAs(chapter).sceneTitle : t.emptyRoom;
    const nowBody = place?.description ? placeText(place.description) : chapter ? readsAs(chapter).sceneDescription : "";
    const done = story ? story.chapters.filter((c) => c.status === "done") : [];
    const open = story ? story.chapters.filter((c) => c.status === "open") : [];
    const locked = story ? story.chapters.filter((c) => c.status === "locked") : [];

    const saveWorld = async () => {
        setBusy(true);
        setStatus(null);
        const init = await initializeWorld(world.worldId, world.name);
        const described = init.ok ? await setWorldFact(world.worldId, "description", world.description || world.name) : { ok: false };
        setBusy(false);
        const error = init.error || described.error || "";
        setStatus(init.ok && described.ok ? t.savedWorld : t.notSaved(error));
        setEngineState(selectedId, await readWorldState(world.worldId));
    };

    const advance = async (minutes: number) => {
        setBusy(true);
        const result = await advanceWorldTime(world.worldId, minutes * 60);
        if (result.ok) updateWorld(selectedId, { minutesElapsed: world.minutesElapsed + minutes });
        setBusy(false);
        setStatus(result.ok ? t.timeMoved(minutes) : t.timeNotMoved);
        setEngineState(selectedId, await readWorldState(world.worldId));
    };

    const choosePlace = async (placeId: string) => {
        setCurrentPlace(selectedId, placeId);
        const target = world.places.find((p) => p.id === placeId);
        if (target) await registerWorldPlace(world.worldId, { id: target.id, name: target.name, description: target.description });
        const result = await moveCharacterInWorld(world.worldId, character?.id ?? "", placeId);
        setStatus(result.ok ? t.placeUpdated : t.placeNotConfirmed(result.error || ""));
    };

    const createPlace = async () => {
        if (!placeName.trim()) return;
        const created = addPlace(selectedId, { name: placeName.trim(), description: placeDescription.trim() });
        setPlaceName("");
        setPlaceDescription("");
        const registered = await registerWorldPlace(world.worldId, {
            id: created.id,
            name: created.name,
            description: created.description,
        });
        const moved = registered.ok
            ? await moveCharacterInWorld(world.worldId, character?.id ?? "", created.id)
            : { ok: false, error: registered.error };
        setStatus(
            registered.ok && moved.ok
                ? t.placeAdded
                : t.placeAddedNotConfirmed(registered.error || moved.error || "")
        );
    };

    return (
        <div className="wd" dir={lang === "ar" ? "rtl" : "ltr"}>
            <header className="wd-head">
                <div className="wd-head-main">
                    <div className="wd-eyebrow">{t.eyebrow}</div>
                    <textarea
                        className="wd-title-input"
                        rows={2}
                        dir="auto"
                        value={shownName}
                        onChange={(event) => updateWorld(selectedId, { name: event.target.value })}
                        aria-label={t.worldNameLabel}
                        placeholder={t.namePlaceholder}
                    />
                    <textarea
                        className="wd-textarea gen-text"
                        rows={4}
                        value={shownDescription}
                        onChange={(event) => updateWorld(selectedId, { description: event.target.value })}
                        placeholder={t.descriptionPlaceholder}
                        aria-label={t.worldNameLabel}
                    />
                    <div className="wd-actions">
                        <button className="wd-btn primary" onClick={() => void saveWorld()} disabled={busy}>
                            {busy ? t.saving : t.saveBtn}
                        </button>
                        <button className="wd-btn" onClick={() => void advance(30)} disabled={busy}>
                            {t.advance30}
                        </button>
                        <button className="wd-btn" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(selectedId)}`)}>
                            {t.goTo(character?.name ?? "")}
                        </button>
                    </div>
                    {status && <p className="wd-status">{status}</p>}
                </div>
                <div className="wd-card">
                    <div className="wd-card-row">
                        <span>{t.places}</span>
                        <strong>{world.places.length}</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>{t.timePassed}</span>
                        <strong>{world.minutesElapsed} {t.minutesShort}</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>{t.messages}</span>
                        <strong>{story?.turns ?? 0}</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>{t.engine}</span>
                        <strong>{world.engineState ? world.engineState : t.notInitialised}</strong>
                    </div>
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
                    <div className="wd-place-eyebrow">{t.rightNow}</div>
                    <h2 className={genClass(nowTitle)}>{isolateName(nowTitle, character?.name)}</h2>
                    <p className={genClass(nowBody)}>
                        {isolateName(nowBody, character?.name) || t.nothingHappened}
                    </p>

                    <div className="wd-sub-head">{t.placesInWorld}</div>
                    <ul className="wd-places">
                        {world.places.map((item) => (
                            <li key={item.id} className={`wd-place-row ${item.id === world.currentPlaceId ? "current" : ""}`}>
                                <button className="wd-place-pick" onClick={() => void choosePlace(item.id)}>
                                    <strong className={genClass(placeText(item.name))}>{isolateName(placeText(item.name), character?.name)}</strong>
                                    {item.description && <span className={genClass(placeText(item.description))}>{isolateName(placeText(item.description), character?.name)}</span>}
                                </button>
                                {item.id === world.currentPlaceId && <span className="wd-now">{t.here}</span>}
                                <button className="wd-place-remove" onClick={() => removePlace(selectedId, item.id)} aria-label={t.remove(item.name)}>
                                    ×
                                </button>
                            </li>
                        ))}
                        {world.places.length === 0 && <li className="wd-muted">{t.noPlaces}</li>}
                    </ul>

                    <div className="wd-add-place">
                        <input
                            className="wd-input"
                            value={placeName}
                            onChange={(event) => setPlaceName(event.target.value)}
                            placeholder={t.newPlace}
                            aria-label={t.newPlace}
                        />
                        <input
                            className="wd-input"
                            value={placeDescription}
                            onChange={(event) => setPlaceDescription(event.target.value)}
                            placeholder={t.whatItsLike}
                            aria-label={t.whatItsLike}
                        />
                        <button className="wd-btn" onClick={() => void createPlace()} disabled={!placeName.trim()}>
                            {t.addPlace}
                        </button>
                    </div>

                    <div className="wd-sub-head">{t.notesHead}</div>
                    <textarea
                        className="wd-textarea"
                        rows={3}
                        dir="auto"
                        value={world.notes}
                        onChange={(event) => updateWorld(selectedId, { notes: event.target.value })}
                        placeholder={t.notesPlaceholder}
                        aria-label={t.notesHead}
                    />
                </section>

                <section className="wd-timeline">
                    <h3>{t.seenHead}</h3>
                    {done.length === 0 && open.length === 0 && (
                        <p className="wd-muted">{t.nothingYet}</p>
                    )}
                    {done.map((c) => (
                        <article key={c.id} className="wd-moment done">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4 className={genClass(readsAs(c).title)}>{isolateName(readsAs(c).title, character?.name)}</h4>
                                <p className={genClass(readsAs(c).hook)}>{isolateName(readsAs(c).hook, character?.name)}</p>
                            </div>
                        </article>
                    ))}
                    {open.map((c) => (
                        <article key={c.id} className="wd-moment open">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4>
                                    <span className={genClass(readsAs(c).title)}>{isolateName(readsAs(c).title, character?.name)}</span> <span className="wd-now">{t.now}</span>
                                </h4>
                                <p className={genClass(readsAs(c).hook)}>{readsAs(c).hook}</p>
                            </div>
                        </article>
                    ))}
                    {locked.map((c) => (
                        <article key={c.id} className="wd-moment locked">
                            <span className="wd-moment-mark" />
                            <div>
                                <h4 className={genClass(readsAs(c).title)}>{readsAs(c).title}</h4>
                                <p>{t.opensAfter(c.unlockAtTurn)}</p>
                            </div>
                        </article>
                    ))}
                </section>
            </div>
        </div>
    );
}
