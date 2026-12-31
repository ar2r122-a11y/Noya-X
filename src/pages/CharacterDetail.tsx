import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { ImageEngineClient } from "../lib/engine/ImageEngineClient";
import { VoiceEngineClient } from "../lib/engine/VoiceEngineClient";
import { RelationshipEngineClient } from "../lib/engine/RelationshipEngineClient";
import { EmotionEngineClient } from "../lib/engine/EmotionEngineClient";
import { MemoryEngineClient } from "../lib/engine/MemoryEngineClient";
import { CharacterEngineClient } from "../lib/engine/CharacterEngineClient";
import clsx from "clsx";
import { createLangFrom } from "../lib/createStrings";
import { PROFILE_STRINGS, valueLabel } from "../lib/profileStrings";
import { num } from "../lib/createStrings";
import "../styles/profile-design.css";

export default function CharacterDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const lang = createLangFrom(searchParams);
    const t = PROFILE_STRINGS[lang];
    const characters = useAppStore((s) => s.characters);
    const images = useAppStore((s) => s.images);
    const addImage = useAppStore((s) => s.addImage);
    const updateCharacter = useAppStore((s) => s.updateCharacter);
    const toggleFavoriteCharacter = useAppStore((s) => s.toggleFavoriteCharacter);
    const addRecentCharacter = useAppStore((s) => s.addRecentCharacter);
    const isFavoriteCharacter = useAppStore((s) => s.isFavoriteCharacter);
    const setCurrentCharacterId = useAppStore((s) => s.setCurrentCharacterId);

    const [generating, setGenerating] = useState(false);
    const [prompt, setPrompt] = useState("");
    const [speaking, setSpeaking] = useState(false);
    const [relationshipData, setRelationshipData] = useState<any>(null);
    const [emotionData, setEmotionData] = useState<any>(null);
    const [memoryData, setMemoryData] = useState<any>(null);
    const [voiceAvailable, setVoiceAvailable] = useState(false);
    const [loadingOptional, setLoadingOptional] = useState(true);
    // The sheet the chat reads, editable after creation: characters made before
    // these fields existed had no way to get them without being rebuilt.
    const [sheet, setSheet] = useState({ description: "", socialLife: "", biography: "", openingMessage: "" });
    const [sheetOpen, setSheetOpen] = useState(false);
    const [sheetStatus, setSheetStatus] = useState<string | null>(null);
    const [savingSheet, setSavingSheet] = useState(false);

    const character = characters.find((c) => c.id === id);
    const characterImages = images.filter((img) => img.characterId === id);
    const isFavorite = character ? isFavoriteCharacter(character.id) : false;

    useEffect(() => {
        if (id) {
            addRecentCharacter(id);
            setCurrentCharacterId(id);
        }
    }, [id, addRecentCharacter, setCurrentCharacterId]);

    useEffect(() => {
        let mounted = true;
        setLoadingOptional(true);

        async function loadOptionalData() {
            try {
                const [voiceEngine, relationshipEngine, emotionEngine, memoryEngine] = await Promise.all([
                    VoiceEngineClient.getEngine(),
                    RelationshipEngineClient.getEngine(),
                    EmotionEngineClient.getEngine(),
                    MemoryEngineClient.getEngine(),
                ]);

                if (!mounted) return;

                setVoiceAvailable(!!voiceEngine);

                if (relationshipEngine && character) {
                    try {
                        const graph = await relationshipEngine.getSocialGraph(character.id);
                        const characterRelationships = graph.relationships.filter(
                            (r: any) => r.targetId === character.id || r.sourceId === character.id
                        );
                        if (characterRelationships.length > 0) {
                            setRelationshipData(characterRelationships[0]);
                        }
                    } catch {
                        // no relationship data
                    }
                }

                if (emotionEngine && character) {
                    try {
                        const state = await emotionEngine.getEmotionalState(character.id);
                        setEmotionData(state);
                    } catch {
                        // no emotion data
                    }
                }

                if (memoryEngine && character) {
                    try {
                        const memories = await memoryEngine.getMemoriesForCharacter({
                            ownerId: character.id,
                            requesterId: character.id,
                            limit: 10,
                            minSalience: 0,
                        });
                        if (memories.length > 0) {
                            setMemoryData(memories);
                        }
                    } catch {
                        // no memory data
                    }
                }
            } catch {
                // optional engines unavailable
            } finally {
                if (mounted) {
                    setLoadingOptional(false);
                }
            }
        }

        if (character) {
            loadOptionalData();
        }

        return () => {
            mounted = false;
        };
    }, [character?.id]);

    const loadSheet = async () => {
        if (!character) return;
        try {
            const engine = await CharacterEngineClient.getEngine();
            const profile: any = await engine.getCharacterById({ characterId: character.id, requesterId: character.id });
            setSheet({
                description: profile?.profile?.description ?? character.description ?? "",
                socialLife: profile?.profile?.socialLife ?? character.personality?.background ?? "",
                biography: profile?.profile?.biography ?? "",
                openingMessage: profile?.profile?.openingMessage ?? ""
            });
        } catch {
            setSheet({
                description: character.description ?? "",
                socialLife: character.personality?.background ?? "",
                biography: "",
                openingMessage: ""
            });
        }
        setSheetOpen(true);
    };

    const saveSheet = async () => {
        if (!character) return;
        setSavingSheet(true);
        setSheetStatus(null);
        try {
            const engine = await CharacterEngineClient.getEngine();
            await engine.updateCharacterSheet({
                characterId: character.id,
                description: sheet.description.trim(),
                socialLife: sheet.socialLife.trim(),
                biography: sheet.biography.trim(),
                openingMessage: sheet.openingMessage.trim(),
                requesterId: character.id,
                claims: { roles: ["user"], permissions: ["update"] }
            } as never);
            updateCharacter(character.id, {
                description: sheet.description.trim(),
                personality: { ...character.personality, background: sheet.socialLife.trim() }
            });
            setSheetStatus("Saved. The chat uses this from the next message.");
        } catch (error) {
            setSheetStatus(error instanceof Error ? error.message : "Could not save.");
        } finally {
            setSavingSheet(false);
        }
    };

    const handleGenerate = async () => {
        if (!character || !prompt.trim()) return;
        setGenerating(true);
        try {
            const engine = await ImageEngineClient.getEngine();
            const result = await engine.generateImage({
                sessionId: character.id,
                ownerId: character.id,
                prompt: prompt.trim(),
                negativePrompt: "",
                mode: "textToImage",
                aspectRatio: "1:1",
                width: 512,
                height: 512,
                candidateCount: 4,
                claims: { roles: ["user"], permissions: ["generate"] }
            });

            const imageRecord = {
                id: result.imageId,
                characterId: character.id,
                prompt: result.prompt,
                candidates: result.candidates.map((c: any) => ({
                    id: c.candidateId || c.assetId,
                    uri: c.uri,
                    score: c.score || 0,
                    width: c.width,
                    height: c.height
                })),
                selectedCandidateId: result.selectedCandidateId,
                status: result.status,
                createdAt: Date.now()
            };
            addImage(imageRecord);
            setPrompt("");
        } catch (err) {
            console.error("Generation failed:", err);
        } finally {
            setGenerating(false);
        }
    };

    const handleSetPrimaryAvatar = async (imageId: string) => {
        if (!character) return;
        const imageRecord = characterImages.find((img) => img.id === imageId);
        const selectedCandidate = imageRecord?.candidates.find((c) => c.id === imageRecord.selectedCandidateId);
        const avatarUri = selectedCandidate?.uri || imageRecord?.candidates[0]?.uri || "";
        updateCharacter(character.id, { avatarImageId: avatarUri });
    };

    const handleVoiceAction = async () => {
        if (!character || !voiceAvailable) return;
        setSpeaking(true);
        try {
            const engine = await VoiceEngineClient.getEngine();
            if (!engine) return;
            await engine.synthesizeSpeech({
                voiceId: character.id,
                text: character.personality.description || `Hello, I am ${character.name}.`,
                voiceProfileId: character.id,
                correlationId: `synth-${Date.now()}`,
                causationId: "",
                claims: { roles: ["user"], permissions: ["voice"] }
            });
        } catch (err) {
            console.error("Voice synthesis failed:", err);
        } finally {
            setSpeaking(false);
        }
    };

    if (!character) {
        return (
            <div className="profile-page" dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="profile-content">
                    <p>{t.notFound}</p>
                    <button className="primary" onClick={() => navigate("/home")}>
                        {t.goHome}
                    </button>
                </div>
            </div>
        );
    }

    const primaryImage = characterImages.find((img) => img.selectedCandidateId) || characterImages[0];
    const primaryImageUri = primaryImage?.candidates.find((c) => c.id === primaryImage.selectedCandidateId)?.uri || primaryImage?.candidates[0]?.uri || character.avatarImageId;

    const relationshipLevel = relationshipData
        ? Math.round(((relationshipData.metrics?.trust || 0) + (relationshipData.metrics?.affinity || 0) + (relationshipData.metrics?.respect || 0) + (relationshipData.metrics?.loyalty || 0)) / 4 * 100)
        : null;

    const moodLabel = emotionData
        ? emotionData.pleasure > 0.6
            ? t.happy
            : emotionData.pleasure > 0.4
            ? t.content
            : emotionData.arousal > 0.6
            ? t.excited
            : t.calm
        : null;

    const memoryHighlights = memoryData
        ? memoryData.slice(0, 3).map((mem: any) => ({
            content: mem.content,
            type: mem.memoryType,
          }))
        : [];

    return (
        <div className="profile-page" dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="profile-hero">
                <div className="profile-hero-bg">
                    {primaryImageUri ? (
                        <img src={primaryImageUri} alt={character.name} />
                    ) : (
                        <div className="profile-hero-placeholder">
                            <span>{character.name.charAt(0).toUpperCase()}</span>
                        </div>
                    )}
                    <div className="profile-hero-gradient" />
                </div>
                <div className="profile-hero-actions">
                    <button className="secondary" onClick={() => navigate("/home")}>
                        {lang === "ar" ? "→" : "←"} {t.back}
                    </button>
                    <div className="profile-hero-buttons">
                        <button
                            className={clsx("icon-btn", { active: isFavorite })}
                            onClick={() => toggleFavoriteCharacter(character.id)}
                            aria-label={isFavorite ? t.removeFavorite : t.addFavorite}
                        >
                            {isFavorite ? "♥" : "♡"}
                        </button>
                        {voiceAvailable && (
                            <button
                                className="icon-btn"
                                onClick={handleVoiceAction}
                                disabled={speaking}
                                aria-label={t.playVoice}
                            >
                                {speaking ? "🔊..." : "🔊"}
                            </button>
                        )}
                        <button className="secondary" onClick={() => navigate("/gallery")}>
                            {t.gallery}
                        </button>
                        <button className="primary" onClick={() => navigate(`/chat?characterId=${character.id}`)}>
                            {t.startChat}
                        </button>
                    </div>
                </div>
            </div>

            <div className="profile-content">
                <div className="profile-header">
                    <div className="profile-avatar-section">
                        <div className="profile-avatar-large">
                            {character.avatarImageId ? (
                                <img src={character.avatarImageId} alt={character.name} />
                            ) : (
                                <div className="avatar-placeholder-large">
                                    <span>{character.name.charAt(0).toUpperCase()}</span>
                                </div>
                            )}
                        </div>
                        <div className="profile-primary-info">
                            <h1 className="profile-name">{character.name}</h1>
                            {/* The create flow stores the name as the title too; printing
                                both put the same word on the page twice. */}
                            {character.title && character.title.trim() !== character.name.trim() && (
                                <p className="profile-title">{character.title}</p>
                            )}
                            <p className="profile-description">{character.description}</p>
                            <div className="profile-meta">
                                {character.age && <span className="meta-chip">{t.age}: {num(character.age, lang)}</span>}
                                {character.gender && <span className="meta-chip">{t.gender}: {character.gender}</span>}
                                {character.role && (
                                    <span className="meta-chip">
                                        {t.role}: {valueLabel(lang, "origin", character.role.toLowerCase())}
                                    </span>
                                )}
                                {character.origin && (
                                    <span className="meta-chip">
                                        {t.origin}: {valueLabel(lang, "origin", character.origin)}
                                    </span>
                                )}
                                {character.language && <span className="meta-chip">{t.language}: {character.language}</span>}
                            </div>
                            <div className="profile-tags">
                                {character.tags.map((tag) => (
                                    <span key={tag} className="tag">
                                        {valueLabel(lang, "style", tag) !== tag
                                            ? valueLabel(lang, "style", tag)
                                            : valueLabel(lang, "look", tag)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <section className="sheet-editor">
                    <div className="sheet-editor-head">
                        <div>
                            <h2>{t.sheetTitle(character.name)}</h2>
                            <p>{t.sheetBody(character.name)}</p>
                        </div>
                        {!sheetOpen && (
                            <button className="secondary" onClick={() => void loadSheet()}>{t.edit}</button>
                        )}
                    </div>
                    {sheetOpen && (
                        <div className="sheet-editor-body">
                            <label>
                                {t.descriptionLabel}
                                <textarea rows={4} value={sheet.description} onChange={(e) => setSheet({ ...sheet, description: e.target.value })} />
                            </label>
                            <label>
                                {t.socialLabel}
                                <textarea rows={3} value={sheet.socialLife} onChange={(e) => setSheet({ ...sheet, socialLife: e.target.value })} />
                            </label>
                            <label>
                                {t.backstoryLabel}
                                <textarea rows={3} value={sheet.biography} onChange={(e) => setSheet({ ...sheet, biography: e.target.value })} />
                            </label>
                            <label>
                                {t.openingLabel}
                                <textarea rows={2} value={sheet.openingMessage} onChange={(e) => setSheet({ ...sheet, openingMessage: e.target.value })} />
                            </label>
                            <div className="sheet-editor-actions">
                                <button className="primary" onClick={() => void saveSheet()} disabled={savingSheet}>
                                    {savingSheet ? t.saving : t.save}
                                </button>
                                <button className="secondary" onClick={() => setSheetOpen(false)} disabled={savingSheet}>{t.close}</button>
                                {sheetStatus && <span className="sheet-editor-status">{sheetStatus}</span>}
                            </div>
                        </div>
                    )}
                </section>

                <div className="profile-sections">
                    {character.personality.traits.some((t) => !character.tags.includes(t.name)) && (
                        <div className="profile-section">
                            <h3 className="section-label">{t.personality}</h3>
                            <div className="trait-list">
                                {character.personality.traits
                                    // The chips at the top of the page already say these.
                                    .filter((t) => !character.tags.includes(t.name))
                                    .map((t) => {
                                        // Stored as ids ("Curious", "warm"): show the word, not the id.
                                        const traitWord = valueLabel(lang, "trait", t.name);
                                        const lookWord = valueLabel(lang, "look", t.name);
                                        return (
                                            <span key={t.name} className="trait-chip">
                                                {traitWord !== t.name ? traitWord : lookWord}
                                            </span>
                                        );
                                    })}
                            </div>
                            {/* The description at the top of the page is the same words. */}
                            {character.personality.description &&
                                character.personality.description.trim() !== character.description.trim() && (
                                    <p className="section-text">{character.personality.description}</p>
                                )}
                        </div>
                    )}

                    {relationshipLevel !== null && !loadingOptional && (
                        <div className="profile-section">
                            <h3 className="section-label">{t.relationship}</h3>
                            <div className="relationship-summary">
                                <div className="relationship-level">
                                    <span className="relationship-level-value">{num(relationshipLevel, lang)}%</span>
                                    <span className="relationship-level-label">{t.bondStrength}</span>
                                </div>
                                <p className="section-text">{t.bondLine(character.name)}</p>
                            </div>
                        </div>
                    )}

                    {moodLabel && !loadingOptional && (
                        <div className="profile-section">
                            <h3 className="section-label">{t.mood}</h3>
                            <div className="mood-display">
                                <span className="mood-emoji">
                                    {emotionData.pleasure > 0.6 ? "😊" : emotionData.pleasure > 0.4 ? "😐" : "😔"}
                                </span>
                                <span className="mood-text">{t.moodLine(character.name, moodLabel ?? "")}</span>
                            </div>
                        </div>
                    )}

                    {memoryHighlights.length > 0 && !loadingOptional && (
                        <div className="profile-section">
                            <h3 className="section-label">{t.memories}</h3>
                            <div className="memory-list">
                                {memoryHighlights.map((mem: any, idx: number) => (
                                    <div key={idx} className="memory-item">
                                        <p className="memory-content">{mem.content}</p>
                                        <span className="memory-type">{mem.type}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="profile-section">
                    <h3 className="section-label">{t.gallerySection}</h3>
                    {characterImages.length === 0 ? (
                        <p className="section-text">{t.noImages}</p>
                    ) : (
                        <div className="gallery-grid">
                            {characterImages.map((img) => (
                                <div key={img.id} className="gallery-card">
                                    <img
                                        src={img.candidates.find((c) => c.id === img.selectedCandidateId)?.uri || img.candidates[0]?.uri}
                                        alt={img.prompt}
                                    />
                                    <div className="gallery-card-actions">
                                        {img.selectedCandidateId && (
                                            <button
                                                className="primary small"
                                                onClick={() => handleSetPrimaryAvatar(img.id)}
                                            >
                                                {t.setAvatar}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="profile-section">
                    <h3 className="section-label">{t.generateImage}</h3>
                    <div className="generation-form">
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={t.generatePlaceholder}
                            disabled={generating}
                        />
                        <button
                            className="primary"
                            onClick={handleGenerate}
                            disabled={generating || !prompt.trim()}
                        >
                            {generating ? t.generating : t.generate}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
