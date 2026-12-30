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
import "../styles/world.css";

/**
 * The place a character lives between conversations. It starts from the
 * character's own story and is then written down for real: the world engine
 * gets the name, the description, the current place and the clock, and this
 * page shows whether each write landed.
 */
export default function World() {
    const navigate = useNavigate();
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
            <div className="wd">
                <div className="wd-empty">
                    <div className="wd-empty-icon">🌍</div>
                    <h2>No world yet</h2>
                    <p>A world appears when a character does. Create one and their place opens with the first chapter.</p>
                    <button className="wd-btn primary" onClick={() => navigate("/characters/create")}>
                        Create a character
                    </button>
                </div>
            </div>
        );
    }

    if (!world) {
        return (
            <div className="wd">
                <div className="wd-empty">
                    <h2>Opening the world…</h2>
                </div>
            </div>
        );
    }

    const place = currentPlaceOf(world);
    const done = story ? story.chapters.filter((c) => c.status === "done") : [];
    const open = story ? story.chapters.filter((c) => c.status === "open") : [];
    const locked = story ? story.chapters.filter((c) => c.status === "locked") : [];

    const saveWorld = async () => {
        setBusy(true);
        setStatus(null);
        const init = await initializeWorld(world.worldId, world.name);
        const described = init.ok ? await setWorldFact(world.worldId, "description", world.description || world.name) : { ok: false };
        setBusy(false);
        setStatus(
            init.ok && described.ok
                ? "World and description saved to the world engine."
                : `The world engine did not accept the change${init.error || described.error ? ` (${init.error || described.error})` : ""}.`
        );
        setEngineState(selectedId, await readWorldState(world.worldId));
    };

    const advance = async (minutes: number) => {
        setBusy(true);
        const result = await advanceWorldTime(world.worldId, minutes * 60);
        if (result.ok) updateWorld(selectedId, { minutesElapsed: world.minutesElapsed + minutes });
        setBusy(false);
        setStatus(result.ok ? `Time moved ${minutes} minutes in the world engine.` : "The world engine did not move the clock.");
        setEngineState(selectedId, await readWorldState(world.worldId));
    };

    const choosePlace = async (placeId: string) => {
        setCurrentPlace(selectedId, placeId);
        const target = world.places.find((p) => p.id === placeId);
        if (target) await registerWorldPlace(world.worldId, { id: target.id, name: target.name, description: target.description });
        const result = await moveCharacterInWorld(world.worldId, character?.id ?? "", placeId);
        setStatus(
            result.ok
                ? "Place updated in the world engine."
                : `Place saved here; the world engine did not confirm it${result.error ? ` (${result.error})` : ""}.`
        );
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
                ? "Place added, registered and the character moved there in the world engine."
                : `Place added here; the world engine did not confirm it${(registered.error || moved.error) ? ` (${registered.error || moved.error})` : ""}.`
        );
    };

    return (
        <div className="wd">
            <header className="wd-head">
                <div className="wd-head-main">
                    <div className="wd-eyebrow">World</div>
                    <input
                        className="wd-title-input"
                        value={world.name}
                        onChange={(event) => updateWorld(selectedId, { name: event.target.value })}
                        aria-label="World name"
                        placeholder="Name this place"
                    />
                    <textarea
                        className="wd-textarea"
                        rows={2}
                        value={world.description}
                        onChange={(event) => updateWorld(selectedId, { description: event.target.value })}
                        placeholder="What is this place like? Light, weather, the sound it makes."
                        aria-label="World description"
                    />
                    <div className="wd-actions">
                        <button className="wd-btn primary" onClick={() => void saveWorld()} disabled={busy}>
                            {busy ? "Saving…" : "Save to the world engine"}
                        </button>
                        <button className="wd-btn" onClick={() => void advance(30)} disabled={busy}>
                            Advance 30 minutes
                        </button>
                        <button className="wd-btn" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(selectedId)}`)}>
                            Go to {character?.name ?? "them"}
                        </button>
                    </div>
                    {status && <p className="wd-status">{status}</p>}
                </div>
                <div className="wd-card">
                    <div className="wd-card-row">
                        <span>Places</span>
                        <strong>{world.places.length}</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>Time passed</span>
                        <strong>{world.minutesElapsed} min</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>Messages</span>
                        <strong>{story?.turns ?? 0}</strong>
                    </div>
                    <div className="wd-card-row">
                        <span>Engine</span>
                        <strong>{world.engineState ? world.engineState : "not initialised"}</strong>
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
                    <div className="wd-place-eyebrow">Right now</div>
                    <h2>{place?.name ?? chapter?.sceneTitle ?? "An empty room"}</h2>
                    <p>
                        {place?.description ||
                            chapter?.sceneDescription ||
                            "Nothing has happened here yet. Add a place below, or send the first message and the story fills it in."}
                    </p>

                    <div className="wd-sub-head">Places in this world</div>
                    <ul className="wd-places">
                        {world.places.map((item) => (
                            <li key={item.id} className={`wd-place-row ${item.id === world.currentPlaceId ? "current" : ""}`}>
                                <button className="wd-place-pick" onClick={() => void choosePlace(item.id)}>
                                    <strong>{item.name}</strong>
                                    {item.description && <span>{item.description}</span>}
                                </button>
                                {item.id === world.currentPlaceId && <span className="wd-now">here</span>}
                                <button className="wd-place-remove" onClick={() => removePlace(selectedId, item.id)} aria-label={`Remove ${item.name}`}>
                                    ×
                                </button>
                            </li>
                        ))}
                        {world.places.length === 0 && <li className="wd-muted">No places yet.</li>}
                    </ul>

                    <div className="wd-add-place">
                        <input
                            className="wd-input"
                            value={placeName}
                            onChange={(event) => setPlaceName(event.target.value)}
                            placeholder="New place"
                            aria-label="New place name"
                        />
                        <input
                            className="wd-input"
                            value={placeDescription}
                            onChange={(event) => setPlaceDescription(event.target.value)}
                            placeholder="What it is like"
                            aria-label="New place description"
                        />
                        <button className="wd-btn" onClick={() => void createPlace()} disabled={!placeName.trim()}>
                            Add place
                        </button>
                    </div>

                    <div className="wd-sub-head">Notes that stay true</div>
                    <textarea
                        className="wd-textarea"
                        rows={3}
                        value={world.notes}
                        onChange={(event) => updateWorld(selectedId, { notes: event.target.value })}
                        placeholder="Facts about this world: who lives where, what changed, what must not be forgotten."
                        aria-label="World notes"
                    />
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
                                <h4>
                                    {c.title} <span className="wd-now">now</span>
                                </h4>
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
