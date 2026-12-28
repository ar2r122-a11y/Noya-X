import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore, Character } from "../lib/state/CharacterStore";
import { CharacterEngineClient } from "../lib/engine/CharacterEngineClient";
import { ImageEngineClient } from "../lib/engine/ImageEngineClient";
import { ImagePromptOrchestrator } from "@nova-x-ai/image/Domain/Services/ImageEngineServices";
import "../styles/character-create.css";

type Step = 1 | 2 | 3 | 4 | 5;

const STEP_LABELS = ["Identity", "Look", "Voice", "Review", "Portrait"];

const SKIN_TONES = [
    { value: "fair", label: "Fair", color: "#fde8d0" },
    { value: "light", label: "Light", color: "#f5d0b5" },
    { value: "medium", label: "Medium", color: "#d4a574" },
    { value: "olive", label: "Olive", color: "#c68642" },
    { value: "tan", label: "Tan", color: "#b5651d" },
    { value: "brown", label: "Brown", color: "#8d5524" },
    { value: "dark", label: "Dark", color: "#5c3317" },
    { value: "ebony", label: "Ebony", color: "#3b271e" }
];

const HAIR_COLORS = [
    { value: "black", label: "Black", color: "#1a1a1a" },
    { value: "dark brown", label: "Dark Brown", color: "#3e2723" },
    { value: "brown", label: "Brown", color: "#5d4037" },
    { value: "light brown", label: "Light Brown", color: "#8d6e63" },
    { value: "blonde", label: "Blonde", color: "#fdd835" },
    { value: "platinum", label: "Platinum", color: "#f5f5f5" },
    { value: "red", label: "Red", color: "#b71c1c" },
    { value: "auburn", label: "Auburn", color: "#80461b" },
    { value: "gray", label: "Gray", color: "#9e9e9e" },
    { value: "white", label: "White", color: "#fafafa" },
    { value: "blue", label: "Blue", color: "#1565c0" },
    { value: "pink", label: "Pink", color: "#ec407a" }
];

const EYE_COLORS = [
    { value: "brown", label: "Brown", color: "#5c3317" },
    { value: "blue", label: "Blue", color: "#4a90e2" },
    { value: "green", label: "Green", color: "#2ecc71" },
    { value: "hazel", label: "Hazel", color: "#b5651d" },
    { value: "gray", label: "Gray", color: "#9e9e9e" },
    { value: "amber", label: "Amber", color: "#ffbf00" },
    { value: "violet", label: "Violet", color: "#8a2be2" },
    { value: "red", label: "Red", color: "#dc143c" }
];

const BODY_TYPES = ["Slim", "Athletic", "Average", "Curvy", "Muscular", "Petite", "Tall", "Stocky"];
const HAIR_STYLES = ["Straight", "Wavy", "Curly", "Coily", "Pixie", "Bob", "Long", "Braided", "Bun", "Messy"];
const CLOTHING_STYLES = ["Casual", "Formal", "Sporty", "Gothic", "Cyberpunk", "Fantasy", "Sci-Fi", "Streetwear", "Business", "Bohemian", "Minimalist", "Vintage"];

const ROLES = ["Companion", "Mentor", "Rival", "Muse", "Confidant", "Guide"];
const TONES = ["warm", "calm", "playful", "dry", "romantic", "formal"];
const SPEAKING_STYLES = ["casual", "poetic", "direct", "formal", "teasing"];

const TRAIT_OPTIONS = [
    "Adventurous", "Ambitious", "Calm", "Cheerful", "Clever", "Confident",
    "Creative", "Curious", "Determined", "Empathetic", "Energetic", "Gentle",
    "Honest", "Humorous", "Imaginative", "Independent", "Intuitive", "Loyal",
    "Optimistic", "Patient", "Protective", "Romantic", "Sarcastic", "Shy",
    "Spontaneous", "Witty", "Mysterious", "Passionate"
];

const MORAL_ALIGNMENTS = ["Lawful Good", "Neutral Good", "Chaotic Good", "Lawful Neutral", "True Neutral", "Chaotic Neutral", "Lawful Evil", "Neutral Evil", "Chaotic Evil"];

/**
 * Portrait presets generated for the platform. They give every new character a
 * real face even when the image engine has no provider configured.
 */
const PORTRAIT_PRESETS = [
    { id: "preset-aria", uri: "/media/companion-aria.jpg", label: "Stage light" },
    { id: "preset-zara", uri: "/media/companion-zara.jpg", label: "Warm study" },
    { id: "preset-kai", uri: "/media/companion-kai.jpg", label: "Studio blue" },
    { id: "preset-mira", uri: "/media/companion-mira.jpg", label: "Neon street" },
    { id: "preset-luna", uri: "/media/companion-luna.jpg", label: "Late cafe" },
    { id: "preset-yuna", uri: "/media/companion-yuna.jpg", label: "Quiet window" },
    { id: "preset-hero", uri: "/media/hero.jpg", label: "Violet portrait" },
    { id: "preset-chat", uri: "/media/chat-luna.jpg", label: "Close portrait" }
];

function isUsableImage(uri: string): boolean {
    if (!uri) return false;
    if (uri.startsWith("/media/")) return true;
    if (uri.startsWith("http://") || uri.startsWith("https://")) return true;
    // The bundled image engine falls back to generated SVG placeholders that
    // spell out "Candidate N"; those are not portraits, so skip them.
    if (uri.startsWith("data:image/svg")) return false;
    return uri.startsWith("data:image/");
}

interface Candidate {
    id: string;
    uri: string;
    score: number;
    width: number;
    height: number;
}

function openingLine(name: string, traits: string[], tone: string): string[] {
    const openers: Record<string, string> = {
        warm: "I was hoping you would show up.",
        calm: "No rush. Sit down and tell me how your day went.",
        playful: "There you are. I already have a question for you.",
        dry: "Well. Look who finally made it.",
        romantic: "I kept the light on for you.",
        formal: "Good evening. I am glad you came by."
    };
    const opener = openers[tone] || openers.calm;
    const trait = traits[0];
    const second = trait
        ? `People call me ${trait.toLowerCase()}, so you will have to judge that for yourself.`
        : "I have been looking forward to meeting you.";
    const name2 = name ? ` I'm ${name}.` : "";
    return [opener + name2, second];
}

export default function CharacterCreate() {
    const navigate = useNavigate();
    const addCharacter = useAppStore((s) => s.addCharacter);
    const addImage = useAppStore((s) => s.addImage);

    const [step, setStep] = useState<Step>(1);
    const [saving, setSaving] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
    const [portrait, setPortrait] = useState<string | null>(null);
    const [engineNote, setEngineNote] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [created, setCreated] = useState<{ id: string; name: string; avatar: string | null } | null>(null);

    const [identity, setIdentity] = useState({
        name: "", title: "", age: "", gender: "", role: "Companion", origin: "", language: "English", dialect: "", description: "", tags: ""
    });
    const [appearance, setAppearance] = useState({
        visualDescription: "",
        skinTone: "", faceCharacteristics: "", bodyType: "", bodySize: "", height: "",
        hairStyle: "", hairLength: "", hairColor: "", eyeCharacteristics: "", eyeColor: "",
        clothing: "", accessories: ""
    });
    const [personality, setPersonality] = useState({
        description: "", speakingStyle: "casual", tone: "warm",
        traits: [] as Array<{ name: string; score: number }>,
        interests: "", likes: "", dislikes: "", background: "", relationshipStyle: "",
        goals: "", moralAlignment: "True Neutral", quirks: "", fears: "", desires: "",
        customInstructions: ""
    });
    const [showAdvanced, setShowAdvanced] = useState(false);

    const traitNames = useMemo(() => personality.traits.map((t) => t.name), [personality.traits]);

    const canNext = useMemo(() => {
        if (step === 1) return identity.name.trim().length > 0;
        if (step === 2) return Boolean(portrait) || Boolean(appearance.hairColor) || Boolean(appearance.bodyType);
        if (step === 3) return personality.traits.length > 0;
        if (step === 5) return Boolean(portrait);
        return true;
    }, [step, identity.name, portrait, appearance.hairColor, appearance.bodyType, personality.traits.length]);

    const toggleTrait = (name: string) => {
        setPersonality((p) => {
            const exists = p.traits.find((t) => t.name === name);
            if (exists) {
                return { ...p, traits: p.traits.filter((t) => t.name !== name) };
            }
            if (p.traits.length >= 5) return p;
            return { ...p, traits: [...p.traits, { name, score: 0.5 }] };
        });
    };

    const buildPrompt = () => {
        const parts: string[] = [];
        if (appearance.visualDescription) parts.push(appearance.visualDescription);
        if (appearance.skinTone) parts.push(`${appearance.skinTone} skin`);
        if (appearance.faceCharacteristics) parts.push(appearance.faceCharacteristics);
        if (appearance.bodyType) parts.push(`${appearance.bodyType} build`);
        if (appearance.hairLength || appearance.hairStyle) parts.push(`${appearance.hairLength} ${appearance.hairStyle} hair`.trim());
        if (appearance.hairColor) parts.push(`${appearance.hairColor} hair color`);
        if (appearance.eyeColor) parts.push(`${appearance.eyeColor} eyes`);
        if (appearance.clothing) parts.push(`wearing ${appearance.clothing.toLowerCase()} clothes`);
        if (appearance.accessories) parts.push(`with ${appearance.accessories}`);
        if (personality.tone) parts.push(`${personality.tone} expression`);
        return parts.join(", ");
    };

    const [generationPrompt, setGenerationPrompt] = useState("");

    useEffect(() => {
        if (step === 5) setGenerationPrompt(buildPrompt());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step]);

    const selectPreset = (uri: string, id: string) => {
        if (!isUsableImage(uri)) return;
        setPortrait(uri);
        setSelectedCandidateId(id);
    };

    const handleGenerateImages = async () => {
        setGenerating(true);
        setError(null);
        setEngineNote(null);
        try {
            const engine = await ImageEngineClient.getEngine();
            const prompt = generationPrompt || buildPrompt();
            const orchestrator = new ImagePromptOrchestrator();
            const compiled = orchestrator.compilePrompt(prompt || "portrait of an AI companion");
            const result = await engine.generateImage({
                sessionId: `char-${Date.now()}`,
                ownerId: "temp",
                prompt: compiled.getCompiledPrompt(),
                negativePrompt: "",
                mode: "textToImage",
                aspectRatio: "3:4",
                width: 768,
                height: 1024,
                candidateCount: 4,
                claims: { roles: ["user"], permissions: ["generate"] },
                visualTags: [
                    appearance.skinTone, appearance.hairStyle, appearance.hairColor,
                    appearance.eyeColor, appearance.bodyType, appearance.clothing
                ].filter(Boolean)
            });

            const raw = Array.isArray(result?.candidates) ? result.candidates : [];
            const mapped: Candidate[] = raw
                .map((c: { candidateId: string; uri?: string; score?: number; width?: number; height?: number }) => ({
                    id: c.candidateId,
                    uri: c.uri || "",
                    score: c.score || 0,
                    width: c.width || 768,
                    height: c.height || 1024
                }))
                .filter((c) => isUsableImage(c.uri));

            if (mapped.length > 0) {
                setCandidates(mapped);
                setPortrait(mapped[0].uri);
                setSelectedCandidateId(mapped[0].id);
            } else {
                setEngineNote(
                    "The image engine is not connected to a provider on this build, so the portrait presets below stand in for generated art. Pick one now; swap it for a generated portrait once the provider is configured."
                );
            }
        } catch (err) {
            setEngineNote(
                "The image engine could not be reached from this build, so the portrait presets below stand in for generated art."
            );
            setError(err instanceof Error ? err.message : null);
        } finally {
            setGenerating(false);
        }
    };

    const handleSaveCharacter = async () => {
        setSaving(true);
        setError(null);
        try {
            const charEngine = await CharacterEngineClient.getEngine();
            const split = (v: string) => v.split(",").map((t) => t.trim()).filter(Boolean);

            await charEngine.createCharacter({
                name: identity.name.trim(),
                title: identity.title.trim() || identity.name.trim(),
                biography: identity.description.trim(),
                tagline: "",
                occupation: identity.role.trim(),
                age: identity.age.trim(),
                origin: identity.origin.trim(),
                gender: identity.gender.trim(),
                role: identity.role.trim(),
                language: identity.language.trim(),
                dialectNotes: split(identity.dialect),
                tags: split(identity.tags),
                visualDescription: appearance.visualDescription.trim() || buildPrompt(),
                clothingStyle: appearance.clothing.toLowerCase().trim() || "casual",
                distinguishingMarks: appearance.faceCharacteristics.trim(),
                skinTone: appearance.skinTone,
                faceCharacteristics: appearance.faceCharacteristics,
                bodyType: appearance.bodyType,
                bodySize: appearance.bodySize,
                height: appearance.height,
                hairStyle: appearance.hairStyle,
                hairLength: appearance.hairLength,
                hairColor: appearance.hairColor,
                eyeCharacteristics: appearance.eyeCharacteristics,
                eyeColor: appearance.eyeColor,
                accessories: split(appearance.accessories),
                personalityDescription: personality.description.trim(),
                speakingStyle: personality.speakingStyle.trim(),
                tone: personality.tone,
                interests: split(personality.interests),
                likes: split(personality.likes),
                dislikes: split(personality.dislikes),
                background: personality.background.trim(),
                relationshipStyle: personality.relationshipStyle.trim(),
                goals: split(personality.goals),
                customInstructions: personality.customInstructions.trim(),
                moralAlignment: personality.moralAlignment,
                quirks: split(personality.quirks),
                fears: split(personality.fears),
                desires: split(personality.desires),
                traits: personality.traits,
                ownerId: `owner-${Date.now()}`,
                claims: { roles: ["user"], permissions: ["create"] }
            });

            const aggregates = await charEngine.getActiveCharacters();
            const createdAggregate = aggregates.find((a) => a.getName() === identity.name.trim());
            const characterId = createdAggregate?.getId().getValue() || `char-${Date.now()}`;

            const newCharacter: Character = {
                id: characterId,
                name: identity.name.trim(),
                title: identity.title.trim() || identity.name.trim(),
                description: identity.description.trim(),
                age: identity.age.trim(),
                gender: identity.gender.trim(),
                role: identity.role.trim(),
                origin: identity.origin.trim(),
                language: identity.language.trim(),
                tags: split(identity.tags),
                createdAt: Date.now(),
                avatarImageId: portrait,
                appearance: {
                    visualDescription: appearance.visualDescription.trim() || buildPrompt(),
                    skinTone: appearance.skinTone,
                    faceCharacteristics: appearance.faceCharacteristics,
                    bodyType: appearance.bodyType,
                    bodySize: appearance.bodySize,
                    height: appearance.height,
                    hairStyle: appearance.hairStyle,
                    hairLength: appearance.hairLength,
                    hairColor: appearance.hairColor,
                    eyeCharacteristics: appearance.eyeCharacteristics,
                    eyeColor: appearance.eyeColor,
                    clothing: appearance.clothing,
                    accessories: split(appearance.accessories)
                },
                personality: {
                    description: personality.description.trim(),
                    speakingStyle: personality.speakingStyle,
                    tone: personality.tone,
                    traits: personality.traits,
                    interests: split(personality.interests),
                    likes: split(personality.likes),
                    dislikes: split(personality.dislikes),
                    background: personality.background.trim(),
                    relationshipStyle: personality.relationshipStyle.trim(),
                    goals: split(personality.goals),
                    moralAlignment: personality.moralAlignment,
                    quirks: split(personality.quirks),
                    fears: split(personality.fears),
                    desires: split(personality.desires),
                    customInstructions: personality.customInstructions.trim()
                },
                voice: {
                    tone: personality.tone,
                    speechTempo: personality.speakingStyle || "normal",
                    vocabularyLevel: "normal",
                    dialectNotes: split(identity.dialect)
                }
            };

            addCharacter(newCharacter);

            if (portrait) {
                addImage({
                    id: `img-${Date.now()}`,
                    characterId,
                    prompt: generationPrompt || buildPrompt(),
                    candidates: (candidates.length > 0 ? candidates : PORTRAIT_PRESETS.map((p) => ({
                        id: p.id, uri: p.uri, score: 0, width: 900, height: 1200
                    }))).map((c) => ({ id: c.id, uri: c.uri, score: c.score, width: c.width, height: c.height })),
                    selectedCandidateId: selectedCandidateId || (candidates[0]?.id ?? PORTRAIT_PRESETS[0].id),
                    status: "Completed",
                    createdAt: Date.now()
                });
            }

            setCreated({ id: characterId, name: newCharacter.name, avatar: portrait });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save character");
        } finally {
            setSaving(false);
        }
    };

    const goNext = () => {
        if (step < 5) setStep((s) => (s + 1) as Step);
    };
    const goBack = () => {
        if (step > 1) setStep((s) => (s - 1) as Step);
    };

    /* ---------------- First message screen ---------------- */
    if (created) {
        const lines = openingLine(created.name, traitNames, personality.tone);
        return (
            <div className="cc">
                <div className="cc-first">
                    <span className="cc-first-badge">
                        <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 15 }}>auto_awesome</span>
                        {created.name} is ready
                    </span>
                    <h2>Say hello to {created.name}</h2>
                    <p className="cc-first-sub">
                        This is the first thing they said. The rest is up to you.
                    </p>

                    <div className="cc-chat-card">
                        <div className="cc-chat-head">
                            <span className="cc-chat-avatar">
                                {created.avatar ? <img src={created.avatar} alt="" /> : null}
                            </span>
                            <span className="cc-chat-id">
                                <strong>{created.name}</strong>
                                <span>Online · mood: {personality.tone}</span>
                            </span>
                        </div>
                        <div className="cc-chat-thread">
                            {lines.map((line, i) => (
                                <div key={i} className="cc-bubble">{line}</div>
                            ))}
                        </div>
                    </div>

                    <div className="cc-first-actions">
                        <button className="cc-btn primary" type="button" onClick={() => navigate(`/chat?characterId=${created.id}`)}>
                            <span className="material-symbols-outlined" aria-hidden="true">chat_bubble</span>
                            Reply to {created.name}
                        </button>
                        <button className="cc-btn secondary" type="button" onClick={() => navigate(`/characters/${created.id}`)}>
                            View profile
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const previewUri = portrait;
    const initials = identity.name.trim().slice(0, 2) || "?";

    return (
        <div className="cc">
            <header className="cc-head">
                <div className="cc-head-left">
                    <button className="cc-back" type="button" onClick={() => navigate("/home")} aria-label="Back to home">
                        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
                    </button>
                    <div>
                        <span className="cc-eyebrow">New character</span>
                        <h1>Create Character</h1>
                    </div>
                </div>
                <div className="cc-steps">
                    {STEP_LABELS.map((label, idx) => (
                        <span
                            key={label}
                            className={`cc-step-dot ${idx + 1 === step ? "active" : ""} ${idx + 1 < step ? "done" : ""}`}
                        >
                            <i>{idx + 1}</i>
                            {label}
                        </span>
                    ))}
                </div>
            </header>

            <div className="cc-body">
                <section className="cc-stage">
                    {error && <div className="cc-error">{error}</div>}

                    {step === 1 && (
                        <div>
                            <h2 className="cc-step-title">Who is this?</h2>
                            <p className="cc-step-sub">
                                A name and a line is enough to start. Everything else can come later.
                            </p>

                            <div className="cc-field">
                                <label htmlFor="name">Name</label>
                                <input
                                    id="name"
                                    className="cc-input cc-input-lg"
                                    type="text"
                                    value={identity.name}
                                    onChange={(e) => setIdentity({ ...identity, name: e.target.value })}
                                    placeholder="Aria"
                                    autoFocus
                                />
                            </div>

                            <div className="cc-field">
                                <label htmlFor="title">Tagline <span className="cc-optional">optional</span></label>
                                <input
                                    id="title"
                                    className="cc-input"
                                    type="text"
                                    value={identity.title}
                                    onChange={(e) => setIdentity({ ...identity, title: e.target.value })}
                                    placeholder="Sings in a bar you can almost hear"
                                />
                            </div>

                            <div className="cc-field">
                                <label htmlFor="description">One line about them <span className="cc-optional">optional</span></label>
                                <textarea
                                    id="description"
                                    className="cc-textarea"
                                    value={identity.description}
                                    onChange={(e) => setIdentity({ ...identity, description: e.target.value })}
                                    placeholder="Late nights, old songs, and a memory for everything you tell her."
                                    rows={3}
                                />
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">What are they to you?</span>
                                <div className="cc-chips">
                                    {ROLES.map((role) => (
                                        <button
                                            key={role}
                                            type="button"
                                            className={`cc-chip ${identity.role === role ? "selected" : ""}`}
                                            onClick={() => setIdentity({ ...identity, role })}
                                        >
                                            {role}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-row">
                                <div className="cc-field">
                                    <label htmlFor="age">Age <span className="cc-optional">optional</span></label>
                                    <input id="age" className="cc-input" type="text" value={identity.age} onChange={(e) => setIdentity({ ...identity, age: e.target.value })} placeholder="26" />
                                </div>
                                <div className="cc-field">
                                    <label htmlFor="gender">Gender <span className="cc-optional">optional</span></label>
                                    <input id="gender" className="cc-input" type="text" value={identity.gender} onChange={(e) => setIdentity({ ...identity, gender: e.target.value })} placeholder="Woman, man, non-binary" />
                                </div>
                            </div>

                            <div className="cc-field">
                                <label htmlFor="tags">Tags <span className="cc-optional">comma separated</span></label>
                                <input id="tags" className="cc-input" type="text" value={identity.tags} onChange={(e) => setIdentity({ ...identity, tags: e.target.value })} placeholder="music, night owl, warm" />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div>
                            <h2 className="cc-step-title">What do they look like?</h2>
                            <p className="cc-step-sub">
                                Pick a face first. The details below refine it, and the preview follows along.
                            </p>

                            <div className="cc-field">
                                <span className="cc-label">Portrait</span>
                                <div className="cc-portraits">
                                    {PORTRAIT_PRESETS.slice(0, 8).map((preset) => (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            className={`cc-portrait ${portrait === preset.uri ? "selected" : ""}`}
                                            onClick={() => selectPreset(preset.uri, preset.id)}
                                            aria-label={`Use portrait ${preset.label}`}
                                        >
                                            <img src={preset.uri} alt={preset.label} loading="lazy" />
                                            {portrait === preset.uri && (
                                                <span className="cc-portrait-tick">
                                                    <span className="material-symbols-outlined" aria-hidden="true">check</span>
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                                <p className="cc-hint">
                                    These are portrait presets. You can also generate portraits from your own description on the last step.
                                </p>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Skin tone</span>
                                <div className="cc-swatches">
                                    {SKIN_TONES.map((tone) => (
                                        <button
                                            key={tone.value}
                                            type="button"
                                            className={`cc-swatch ${appearance.skinTone === tone.value ? "selected" : ""}`}
                                            style={{ background: tone.color }}
                                            onClick={() => setAppearance({ ...appearance, skinTone: tone.value })}
                                            title={tone.label}
                                        >
                                            <span>{tone.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Body Type</span>
                                <div className="cc-chips">
                                    {BODY_TYPES.map((type) => (
                                        <button
                                            key={type}
                                            type="button"
                                            className={`cc-chip ${appearance.bodyType === type ? "selected" : ""}`}
                                            onClick={() => setAppearance({ ...appearance, bodyType: type })}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Hair style</span>
                                <div className="cc-chips">
                                    {HAIR_STYLES.map((style) => (
                                        <button
                                            key={style}
                                            type="button"
                                            className={`cc-chip ${appearance.hairStyle === style ? "selected" : ""}`}
                                            onClick={() => setAppearance({ ...appearance, hairStyle: style })}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Hair Color</span>
                                <div className="cc-swatches">
                                    {HAIR_COLORS.map((color) => (
                                        <button
                                            key={color.value}
                                            type="button"
                                            className={`cc-swatch ${appearance.hairColor === color.value ? "selected" : ""}`}
                                            style={{ background: color.color }}
                                            onClick={() => setAppearance({ ...appearance, hairColor: color.value })}
                                            title={color.label}
                                            aria-label={color.label}
                                        >
                                            <span>{color.label}</span>
                                        </button>
                                    ))}
                                </div>
                                <p className="cc-hint">
                                    {HAIR_COLORS.map((c) => c.label).join(" · ")}
                                </p>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Eye color</span>
                                <div className="cc-swatches">
                                    {EYE_COLORS.map((color) => (
                                        <button
                                            key={color.value}
                                            type="button"
                                            className={`cc-swatch ${appearance.eyeColor === color.value ? "selected" : ""}`}
                                            style={{ background: color.color }}
                                            onClick={() => setAppearance({ ...appearance, eyeColor: color.value })}
                                            title={color.label}
                                        >
                                            <span>{color.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Clothing</span>
                                <div className="cc-chips">
                                    {CLOTHING_STYLES.map((style) => (
                                        <button
                                            key={style}
                                            type="button"
                                            className={`cc-chip ${appearance.clothing === style ? "selected" : ""}`}
                                            onClick={() => setAppearance({ ...appearance, clothing: style })}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-row">
                                <div className="cc-field">
                                    <label htmlFor="height">Height <span className="cc-optional">optional</span></label>
                                    <input id="height" className="cc-input" type="text" value={appearance.height} onChange={(e) => setAppearance({ ...appearance, height: e.target.value })} placeholder="5'9&quot;" />
                                </div>
                                <div className="cc-field">
                                    <label htmlFor="accessories">Accessories <span className="cc-optional">optional</span></label>
                                    <input id="accessories" className="cc-input" type="text" value={appearance.accessories} onChange={(e) => setAppearance({ ...appearance, accessories: e.target.value })} placeholder="silver chain, leather jacket" />
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div>
                            <h2 className="cc-step-title">How do they talk?</h2>
                            <p className="cc-step-sub">
                                Pick a few traits and a tone. This is what you will feel in the first minute of a conversation.
                            </p>

                            <div className="cc-field">
                                <span className="cc-label">Traits <span className="cc-optional">up to 5</span></span>
                                <div className="cc-chips trait-grid">
                                    {TRAIT_OPTIONS.map((trait) => {
                                        const selected = traitNames.includes(trait);
                                        return (
                                            <button
                                                key={trait}
                                                type="button"
                                                className={`cc-chip ${selected ? "selected" : ""}`}
                                                onClick={() => toggleTrait(trait)}
                                            >
                                                {trait}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Tone</span>
                                <div className="cc-chips">
                                    {TONES.map((tone) => (
                                        <button
                                            key={tone}
                                            type="button"
                                            className={`cc-chip ${personality.tone === tone ? "selected" : ""}`}
                                            onClick={() => setPersonality({ ...personality, tone })}
                                        >
                                            {tone}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <span className="cc-label">Speaking style</span>
                                <div className="cc-chips">
                                    {SPEAKING_STYLES.map((style) => (
                                        <button
                                            key={style}
                                            type="button"
                                            className={`cc-chip ${personality.speakingStyle === style ? "selected" : ""}`}
                                            onClick={() => setPersonality({ ...personality, speakingStyle: style })}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <label htmlFor="interests">What are they into? <span className="cc-optional">comma separated</span></label>
                                <input id="interests" className="cc-input" type="text" value={personality.interests} onChange={(e) => setPersonality({ ...personality, interests: e.target.value })} placeholder="old records, rain, late trains" />
                            </div>

                            <div className="cc-field">
                                <label htmlFor="pdesc">How would you describe them? <span className="cc-optional">optional</span></label>
                                <textarea id="pdesc" className="cc-textarea" value={personality.description} onChange={(e) => setPersonality({ ...personality, description: e.target.value })} placeholder="Warm but guarded. Notices small things and remembers them." rows={3} />
                            </div>

                            <div className="cc-field">
                                <button type="button" className="cc-chip" onClick={() => setShowAdvanced((v) => !v)}>
                                    {showAdvanced ? "Hide extra detail" : "Add more detail (optional)"}
                                </button>
                            </div>

                            {showAdvanced && (
                                <div>
                                    <div className="cc-row">
                                        <div className="cc-field">
                                            <label htmlFor="likes">Likes</label>
                                            <input id="likes" className="cc-input" type="text" value={personality.likes} onChange={(e) => setPersonality({ ...personality, likes: e.target.value })} placeholder="quiet mornings" />
                                        </div>
                                        <div className="cc-field">
                                            <label htmlFor="dislikes">Dislikes</label>
                                            <input id="dislikes" className="cc-input" type="text" value={personality.dislikes} onChange={(e) => setPersonality({ ...personality, dislikes: e.target.value })} placeholder="being rushed" />
                                        </div>
                                    </div>
                                    <div className="cc-row">
                                        <div className="cc-field">
                                            <label htmlFor="goals">Goals</label>
                                            <input id="goals" className="cc-input" type="text" value={personality.goals} onChange={(e) => setPersonality({ ...personality, goals: e.target.value })} placeholder="write one good song" />
                                        </div>
                                        <div className="cc-field">
                                            <label htmlFor="quirks">Quirks</label>
                                            <input id="quirks" className="cc-input" type="text" value={personality.quirks} onChange={(e) => setPersonality({ ...personality, quirks: e.target.value })} placeholder="hums when thinking" />
                                        </div>
                                    </div>
                                    <div className="cc-row">
                                        <div className="cc-field">
                                            <label htmlFor="fears">Fears</label>
                                            <input id="fears" className="cc-input" type="text" value={personality.fears} onChange={(e) => setPersonality({ ...personality, fears: e.target.value })} placeholder="being forgotten" />
                                        </div>
                                        <div className="cc-field">
                                            <label htmlFor="desires">Desires</label>
                                            <input id="desires" className="cc-input" type="text" value={personality.desires} onChange={(e) => setPersonality({ ...personality, desires: e.target.value })} placeholder="to be understood" />
                                        </div>
                                    </div>
                                    <div className="cc-field">
                                        <label htmlFor="background">Background</label>
                                        <textarea id="background" className="cc-textarea" value={personality.background} onChange={(e) => setPersonality({ ...personality, background: e.target.value })} rows={2} placeholder="Where they come from, what shaped them." />
                                    </div>
                                    <div className="cc-field">
                                        <label htmlFor="instructions">Anything they should always do? <span className="cc-optional">optional</span></label>
                                        <textarea id="instructions" className="cc-textarea" value={personality.customInstructions} onChange={(e) => setPersonality({ ...personality, customInstructions: e.target.value })} rows={2} placeholder="Ask about my day before talking about herself." />
                                    </div>
                                    <div className="cc-field">
                                        <span className="cc-label">Moral alignment</span>
                                        <div className="cc-chips">
                                            {MORAL_ALIGNMENTS.map((alignment) => (
                                                <button
                                                    key={alignment}
                                                    type="button"
                                                    className={`cc-chip ${personality.moralAlignment === alignment ? "selected" : ""}`}
                                                    onClick={() => setPersonality({ ...personality, moralAlignment: alignment })}
                                                >
                                                    {alignment}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 4 && (
                        <div>
                            <h2 className="cc-step-title">Does this feel right?</h2>
                            <p className="cc-step-sub">Everything here can be changed later from the character profile.</p>

                            <div className="cc-review">
                                <div className="cc-review-card">
                                    <h3>Identity</h3>
                                    <div className="cc-review-row"><b>Name</b><span>{identity.name || "—"}</span></div>
                                    {identity.title && <div className="cc-review-row"><b>Tagline</b><span>{identity.title}</span></div>}
                                    {identity.description && <div className="cc-review-row"><b>About</b><span>{identity.description}</span></div>}
                                    <div className="cc-review-row"><b>Role</b><span>{identity.role}</span></div>
                                    {identity.age && <div className="cc-review-row"><b>Age</b><span>{identity.age}</span></div>}
                                    {identity.gender && <div className="cc-review-row"><b>Gender</b><span>{identity.gender}</span></div>}
                                    {identity.tags && <div className="cc-review-row"><b>Tags</b><span>{identity.tags}</span></div>}
                                </div>

                                <div className="cc-review-card">
                                    <h3>Look</h3>
                                    <div className="cc-review-row"><b>Portrait</b><span>{portrait ? "Selected" : "Not chosen yet"}</span></div>
                                    {appearance.bodyType && <div className="cc-review-row"><b>Build</b><span>{appearance.bodyType}</span></div>}
                                    {appearance.hairStyle && <div className="cc-review-row"><b>Hair</b><span>{[appearance.hairColor, appearance.hairLength, appearance.hairStyle].filter(Boolean).join(" ")}</span></div>}
                                    {appearance.eyeColor && <div className="cc-review-row"><b>Eyes</b><span>{appearance.eyeColor}</span></div>}
                                    {appearance.clothing && <div className="cc-review-row"><b>Clothes</b><span>{appearance.clothing}</span></div>}
                                </div>

                                <div className="cc-review-card">
                                    <h3>Voice</h3>
                                    <div className="cc-review-row"><b>Traits</b><span>{traitNames.join(", ") || "—"}</span></div>
                                    <div className="cc-review-row"><b>Tone</b><span>{personality.tone}</span></div>
                                    <div className="cc-review-row"><b>Style</b><span>{personality.speakingStyle}</span></div>
                                    {personality.interests && <div className="cc-review-row"><b>Into</b><span>{personality.interests}</span></div>}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div>
                            <h2 className="cc-step-title">Give them a face</h2>
                            <p className="cc-step-sub">
                                Generate a portrait from everything you just set, or keep a preset. This is the last step.
                            </p>

                            {engineNote && (
                                <div className="cc-note">
                                    <span className="material-symbols-outlined" aria-hidden="true">info</span>
                                    <span>{engineNote}</span>
                                </div>
                            )}

                            <div className="cc-foot-actions" style={{ marginBottom: 16 }}>
                                <button className="cc-btn primary" type="button" onClick={handleGenerateImages} disabled={generating}>
                                    <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                                    {generating ? "Generating..." : "Generate Avatars"}
                                </button>
                            </div>

                            {candidates.length > 0 && (
                                <div className="candidate-grid">
                                    {candidates.map((candidate) => (
                                        <button
                                            key={candidate.id}
                                            type="button"
                                            className={`candidate-card ${selectedCandidateId === candidate.id ? "selected" : ""}`}
                                            onClick={() => selectPreset(candidate.uri, candidate.id)}
                                        >
                                            <img src={candidate.uri} alt="Generated portrait candidate" />
                                            {selectedCandidateId === candidate.id && <span className="candidate-badge">Primary</span>}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="cc-field">
                                <span className="cc-label">{candidates.length > 0 ? "Or keep a preset" : "Portrait presets"}</span>
                                <div className="cc-portraits">
                                    {PORTRAIT_PRESETS.map((preset) => (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            className={`cc-portrait ${portrait === preset.uri ? "selected" : ""}`}
                                            onClick={() => selectPreset(preset.uri, preset.id)}
                                            aria-label={`Use portrait ${preset.label}`}
                                        >
                                            <img src={preset.uri} alt={preset.label} loading="lazy" />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="cc-field">
                                <label htmlFor="prompt">Portrait description <span className="cc-optional">used when generating</span></label>
                                <textarea
                                    id="prompt"
                                    className="cc-textarea"
                                    value={generationPrompt}
                                    onChange={(e) => setGenerationPrompt(e.target.value)}
                                    rows={3}
                                    placeholder="Describe the look you want..."
                                />
                            </div>
                        </div>
                    )}
                </section>

                <aside className="cc-preview">
                    <div className="cc-preview-media">
                        {previewUri ? (
                            <img src={previewUri} alt={identity.name ? `${identity.name} preview` : "Character preview"} />
                        ) : (
                            <span className="cc-preview-initials">{initials}</span>
                        )}
                        <span className="cc-preview-caption">
                            {previewUri ? "Portrait selected" : "Preview"}
                        </span>
                    </div>
                    <div className="cc-preview-body">
                        <div className="cc-preview-name">{identity.name.trim() || "Unnamed"}</div>
                        <div className="cc-preview-tag">
                            {identity.title.trim() || "A new companion, still taking shape."}
                        </div>
                        <div className="cc-preview-meta">
                            <span>{identity.role}</span>
                            {identity.age && <span>{identity.age}</span>}
                            <span>{personality.tone}</span>
                        </div>
                        {traitNames.length > 0 && (
                            <div className="cc-preview-traits">
                                {traitNames.map((trait) => <span key={trait}>{trait}</span>)}
                            </div>
                        )}
                        <div className="cc-preview-foot">
                            Step {step} of 5 · {STEP_LABELS[step - 1]}
                        </div>
                    </div>
                </aside>
            </div>

            <footer className="cc-foot">
                <div className="cc-foot-left">
                    {step === 1 && "Start with a name. You can skip anything that does not matter to you."}
                    {step === 2 && "Pick a portrait so the character has a face from the start."}
                    {step === 3 && "Traits and tone shape the first conversation."}
                    {step === 4 && "Check the summary, then give them a face."}
                    {step === 5 && (portrait ? "Ready when you are." : "Choose or generate a portrait to finish.")}
                </div>
                <div className="cc-foot-actions">
                    {step > 1 && (
                        <button className="cc-btn secondary" type="button" onClick={goBack}>
                            Back
                        </button>
                    )}
                    {step < 5 && (
                        <button className="cc-btn primary" type="button" onClick={goNext} disabled={!canNext}>
                            Next
                            <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                        </button>
                    )}
                    {step === 5 && (
                        <button className="cc-btn primary" type="button" onClick={handleSaveCharacter} disabled={!canNext || saving}>
                            {saving ? "Creating..." : "Save Character"}
                        </button>
                    )}
                </div>
            </footer>
        </div>
    );
}
