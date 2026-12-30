import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore, Character } from "../lib/state/CharacterStore";
import { useStoryStore } from "../lib/state/StoryStore";
import { generatePortrait } from "../lib/engine/PortraitGenerator";
import { CharacterEngineClient } from "../lib/engine/CharacterEngineClient";
import "../styles/character-create.css";

/**
 * Character creation, eleven screens, one question each.
 * Every answer is a picture, the preview updates on every pick, and the same
 * answers feed the character record the rest of the app reads.
 */

type StepId =
    | "about"
    | "social"
    | "story"
    | "opening"
    | "image"
    | "style"
    | "origin"
    | "age"
    | "hair"
    | "hairColor"
    | "look"
    | "trait"
    | "voice"
    | "background"
    | "interests"
    | "name";

type Option = { id: string; label: string; sub?: string; img: string; writes?: string };

const IMG = (name: string) => `/media/cc/cc-${name}.jpg`;

const STYLES: Option[] = [
    { id: "realistic", label: "Realistic", sub: "Photographic, natural skin", img: IMG("style-realistic") },
    { id: "anime", label: "Anime", sub: "Clean lines, cel shading", img: IMG("style-anime") },
    { id: "painterly", label: "Painterly", sub: "Soft brush strokes", img: IMG("style-painterly") }
];

const ORIGINS: Option[] = [
    { id: "mediterranean", label: "Mediterranean", sub: "Olive skin, dark waves", img: IMG("origin-mediterranean") },
    { id: "northern", label: "Northern", sub: "Fair skin, light eyes", img: IMG("origin-northern") },
    { id: "eastern", label: "Eastern", sub: "Straight dark hair", img: IMG("origin-east") }
];

const AGES: Option[] = [
    { id: "22", label: "Early twenties", sub: "Fresh, open", img: IMG("age-young") },
    { id: "32", label: "Thirties", sub: "Composed, settled", img: IMG("age-adult") },
    { id: "45", label: "Forties", sub: "Mature, warm", img: IMG("age-mature") }
];

const HAIR_STYLES: Option[] = [
    { id: "long straight", label: "Long straight", img: IMG("hair-straight") },
    { id: "wavy", label: "Wavy", img: IMG("hair-wavy") },
    { id: "bob", label: "Bob", img: IMG("hair-bob") },
    { id: "curly", label: "Curly", img: IMG("hair-curly") },
    { id: "braided", label: "Braided", img: IMG("hair-braided") },
    { id: "ponytail", label: "Ponytail", img: IMG("hair-ponytail") }
];

const HAIR_COLORS: Option[] = [
    { id: "black", label: "Black", img: IMG("color-black") },
    { id: "brown", label: "Brown", img: IMG("color-brown") },
    { id: "auburn", label: "Auburn", img: IMG("color-auburn") },
    { id: "blonde", label: "Blonde", img: IMG("color-blonde") },
    { id: "silver", label: "Silver", img: IMG("color-silver") },
    { id: "violet", label: "Violet", img: IMG("color-violet") }
];

const LOOKS: Option[] = [
    { id: "calm", label: "Calm", sub: "Soft, unhurried", img: IMG("look-calm") },
    { id: "sharp", label: "Sharp", sub: "Direct, decided", img: IMG("look-sharp") },
    { id: "warm", label: "Warm", sub: "Open, friendly", img: IMG("look-warm") },
    { id: "mysterious", label: "Mysterious", sub: "Half in shadow", img: IMG("look-mysterious") },
    { id: "playful", label: "Playful", sub: "Quick, teasing", img: IMG("look-playful") },
    { id: "elegant", label: "Elegant", sub: "Poised, refined", img: IMG("look-elegant") }
];

const TRAITS: Option[] = [
    { id: "Loyal", label: "Loyal", sub: "Stays, no matter what", img: IMG("trait-loyal") },
    { id: "Curious", label: "Curious", sub: "Asks the next question", img: IMG("trait-curious") },
    { id: "Bold", label: "Bold", sub: "Moves first", img: IMG("trait-bold") },
    { id: "Gentle", label: "Gentle", sub: "Careful with people", img: IMG("trait-gentle") },
    { id: "Witty", label: "Witty", sub: "Finds the joke", img: IMG("trait-witty") },
    { id: "Stoic", label: "Stoic", sub: "Steady under weight", img: IMG("trait-stoic") }
];

const VOICES: Option[] = [
    { id: "soft", label: "Soft", sub: "Low, close, unhurried", img: IMG("voice-soft") },
    { id: "playful", label: "Playful", sub: "Bright, quick", img: IMG("voice-playful") },
    { id: "direct", label: "Direct", sub: "Plain, no padding", img: IMG("voice-direct") },
    { id: "low", label: "Low", sub: "Quiet, deliberate", img: IMG("voice-low") }
];

const BACKGROUNDS: Option[] = [
    { id: "city", label: "Neon city", sub: "Grew up between late trains", img: IMG("bg-city") },
    { id: "academy", label: "Old academy", sub: "Raised in libraries and rules", img: IMG("bg-academy") },
    { id: "coast", label: "Quiet coast", sub: "Left a small town to see more", img: IMG("bg-coast") }
];

const INTERESTS: Option[] = [
    { id: "books", label: "Books", img: IMG("interest-books") },
    { id: "music", label: "Music", img: IMG("interest-music") },
    { id: "travel", label: "Travel", img: IMG("interest-travel") },
    { id: "art", label: "Art", img: IMG("interest-art") },
    { id: "technology", label: "Technology", img: IMG("interest-tech") },
    { id: "nature", label: "Nature", img: IMG("interest-nature") }
];

const STEP_ORDER: StepId[] = [
    "style", "origin", "age", "hair", "hairColor", "look", "trait", "voice", "background", "interests", "name",
    "about", "social", "story", "opening", "image"
];

const STEP_QUESTIONS: Record<StepId, { title: string; sub: string }> = {
    style: { title: "How should they be drawn?", sub: "This sets the art style of every portrait you see next." },
    origin: { title: "Where are they from?", sub: "Faces, features and the small details of where they grew up." },
    age: { title: "How old are they?", sub: "Age changes the voice as much as the face." },
    hair: { title: "Their hair?", sub: "Shape first." },
    hairColor: { title: "And the colour?", sub: "Same face, different light." },
    look: { title: "What do people notice first?", sub: "The expression they wear when they are not performing." },
    trait: { title: "What are they like?", sub: "One trait leads the rest of who they are." },
    voice: { title: "How do they speak?", sub: "This is the line you will read first." },
    background: { title: "Where did they come from?", sub: "A short past gives the present weight." },
    interests: { title: "What do they care about?", sub: "Pick as many as fit." },
    about: { title: "Describe them in detail", sub: "Who they are, how they talk, what they carry. This is the character the chat reads." },
    social: { title: "Their life around other people", sub: "Work, friends, family, what people say about them." },
    story: { title: "Their story so far", sub: "Where they come from and what brought them here." },
    opening: { title: "The first thing they say", sub: "Their opening message. Leave it empty and they will improvise." },
    image: { title: "Their portrait", sub: "Generate it from a description, or upload a picture you already have." },
    name: { title: "What is their name?", sub: "The last thing before they speak." }
};

type Answers = {
    style: string;
    origin: string;
    age: string;
    hair: string;
    hairColor: string;
    look: string;
    trait: string;
    voice: string;
    background: string;
    interests: string[];
    name: string;
    description: string;
    about: string;
    social: string;
    story: string;
    opening: string;
    imageMode: "generate" | "upload" | "";
    imagePrompt: string;
    uploadedImage: string;
};

const EMPTY: Answers = {
    style: "", origin: "", age: "", hair: "", hairColor: "", look: "",
    trait: "", voice: "", background: "", interests: [], name: "", description: "",
    about: "", social: "", story: "", opening: "", imageMode: "", imagePrompt: "", uploadedImage: ""
};

const NAME_IDEAS = ["Aria", "Selin", "Noor", "Mira", "Yara"];

function labelOf(list: Option[], id: string) {
    return list.find((o) => o.id === id)?.label ?? "";
}

function taglineOf(a: Answers) {
    const parts: string[] = [];
    if (a.trait) parts.push(a.trait.toLowerCase());
    if (a.look) parts.push(`${a.look.toLowerCase()} eyes`);
    const who = parts.length ? parts.join(", ") : "still forming";
    const where = a.background ? ` Keeps ${labelOf(BACKGROUNDS, a.background).toLowerCase()} close.` : "";
    const voice = a.voice ? ` Speaks ${a.voice}.` : "";
    return `${who.charAt(0).toUpperCase()}${who.slice(1)}.${where}${voice}`.replace(/\s+/g, " ").trim();
}

function openingLine(a: Answers) {
    const name = a.name.trim() || "I";
    const byTrait: Record<string, string> = {
        Loyal: "I'm not going anywhere. Start wherever you like.",
        Curious: "Tell me the part you left out last time.",
        Bold: "Say it plainly. I can take it.",
        Gentle: "Take your time. I'm listening.",
        Witty: "You look like someone with a story and no alibi.",
        Stoic: "I'm here. Say what you came to say."
    };
    const line = byTrait[a.trait] || "I've been waiting for you to start.";
    return line;
}

export default function CharacterCreate() {
    const navigate = useNavigate();
    const { addCharacter, addImage } = useAppStore();
    const ensureStory = useStoryStore((s) => s.ensureStory);

    const [stepIndex, setStepIndex] = useState(0);
    const [answers, setAnswers] = useState<Answers>(EMPTY);
    const [portrait, setPortrait] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [created, setCreated] = useState<{ id: string; name: string; avatar: string | null } | null>(null);

    const step = STEP_ORDER[stepIndex];
    const question = STEP_QUESTIONS[step];

    const previewName = answers.name.trim() || "New character";
    const tagline = useMemo(() => taglineOf(answers), [answers]);

    const canContinue = useMemo(() => {
        if (step === "name") return answers.name.trim().length > 0;
        if (step === "interests") return answers.interests.length > 0;
        if (step === "about") return answers.about.trim().length > 10;
        if (step === "social" || step === "story" || step === "opening") return true;
        if (step === "image") return answers.imageMode === "upload" ? Boolean(answers.uploadedImage) : answers.imageMode === "generate";
        return Boolean(answers[step as keyof Answers]);
    }, [step, answers]);

    const pick = (id: string, img?: string) => {
        setAnswers((a) => ({ ...a, [step]: id }));
        if (img) setPortrait(img);
    };

    const toggleInterest = (id: string, img?: string) => {
        setAnswers((a) => ({
            ...a,
            interests: a.interests.includes(id) ? a.interests.filter((x) => x !== id) : [...a.interests, id]
        }));
        if (img) setPortrait(img);
    };

    const scrollTop = () => {
        if (typeof window !== "undefined") window.scrollTo({ top: 0 });
    };

    const goNext = () => {
        if (!canContinue) return;
        scrollTop();
        if (stepIndex < STEP_ORDER.length - 1) setStepIndex((i) => i + 1);
        else void createCharacter();
    };

    const goBack = () => {
        if (stepIndex > 0) {
            scrollTop();
            setStepIndex((i) => i - 1);
        }
    };

    const createCharacter = async () => {
        setSaving(true);
        setError(null);
        try {
            const charEngine = await CharacterEngineClient.getEngine();
            const split = (v: string) => v.split(",").map((t) => t.trim()).filter(Boolean);

            const visual = [
                answers.description.trim(),
                `${labelOf(STYLES, answers.style)} portrait`,
                `${labelOf(HAIR_COLORS, answers.hairColor)} ${answers.hair} hair`,
                `${answers.look} expression`,
                labelOf(ORIGINS, answers.origin),
                `${answers.age} years old`
            ].filter(Boolean).join(", ");

            await charEngine.createCharacter({
                name: answers.name.trim(),
                title: answers.name.trim(),
                biography: [answers.story.trim(), labelOf(BACKGROUNDS, answers.background)].filter(Boolean).join(" — "),
                tagline: tagline,
                occupation: "",
                age: answers.age,
                origin: answers.origin,
                gender: "",
                role: "",
                language: "",
                dialectNotes: [],
                tags: [answers.style, answers.look].filter(Boolean),
                visualDescription: visual,
                clothingStyle: "casual",
                distinguishingMarks: "",
                skinTone: "",
                faceCharacteristics: answers.look,
                bodyType: "",
                bodySize: "",
                height: "",
                hairStyle: answers.hair,
                hairLength: "",
                hairColor: answers.hairColor,
                eyeCharacteristics: answers.look,
                eyeColor: "",
                accessories: [],
                personalityDescription: answers.about.trim() || tagline,
                speakingStyle: answers.voice,
                tone: answers.look || "calm",
                interests: answers.interests.map((i) => labelOf(INTERESTS, i)),
                likes: [],
                dislikes: [],
                background: [answers.story.trim(), answers.social.trim(), labelOf(BACKGROUNDS, answers.background)].filter(Boolean).join("\n"),
                relationshipStyle: answers.social.trim(),
                goals: [],
                customInstructions: "",
                moralAlignment: "True Neutral",
                quirks: [],
                fears: [],
                desires: [],
                traits: [answers.trait, answers.look].filter(Boolean).map((name) => ({ name, score: 0.8 })),
                ownerId: `owner-${Date.now()}`,
                claims: { roles: ["user"], permissions: ["create"] },
                // These three are the character sheet the chat reads. They used
                // to be saved in the app store only, so the model never saw them.
                description: answers.about.trim(),
                socialLife: answers.social.trim(),
                openingMessage: answers.opening.trim() || openingLine(answers)
            });

            let generated: string | null = answers.uploadedImage || null;
            if (!generated) {
                setGenerating(true);
                try {
                    const portraitResult = await generatePortrait(answers, {
                        prompt: answers.imagePrompt.trim() || undefined,
                    });
                    generated = portraitResult?.dataUri ?? null;
                } catch {
                    generated = null;
                } finally {
                    setGenerating(false);
                }
            }
            const avatar = generated ?? portrait;

            const aggregates = await charEngine.getActiveCharacters();
            const createdAggregate = aggregates.find((a) => a.getName() === answers.name.trim());
            const characterId = createdAggregate?.getId().getValue() || `char-${Date.now()}`;

            const newCharacter: Character = {
                id: characterId,
                name: answers.name.trim(),
                title: answers.name.trim(),
                description: answers.about.trim() || labelOf(BACKGROUNDS, answers.background),
                age: answers.age,
                gender: "",
                role: "",
                origin: answers.origin,
                language: "",
                tags: [answers.style, answers.look].filter(Boolean),
                createdAt: Date.now(),
                avatarImageId: avatar,
                appearance: {
                    visualDescription: visual,
                    skinTone: "",
                    faceCharacteristics: answers.look,
                    bodyType: "",
                    bodySize: "",
                    height: "",
                    hairStyle: answers.hair,
                    hairLength: "",
                    hairColor: answers.hairColor,
                    eyeCharacteristics: answers.look,
                    eyeColor: "",
                    clothing: "casual",
                    accessories: []
                },
                personality: {
                    description: answers.about.trim() || tagline,
                    speakingStyle: answers.voice,
                    tone: answers.look || "calm",
                    traits: [answers.trait, answers.look].filter(Boolean).map((name) => ({ name, score: 0.8 })),
                    interests: answers.interests.map((i) => labelOf(INTERESTS, i)),
                    likes: [],
                    dislikes: [],
                    background: [answers.story.trim(), answers.social.trim(), labelOf(BACKGROUNDS, answers.background)].filter(Boolean).join("\n"),
                    relationshipStyle: answers.social.trim(),
                    goals: [],
                    moralAlignment: "True Neutral",
                    quirks: [],
                    fears: [],
                    desires: [],
                    customInstructions: ""
                },
                voice: {
                    tone: answers.look || "calm",
                    speechTempo: "normal",
                    vocabularyLevel: "normal",
                    dialectNotes: []
                }
            };

            addCharacter(newCharacter);
            ensureStory(newCharacter);

            if (avatar) {
                addImage({
                    id: `img-${Date.now()}`,
                    characterId,
                    prompt: visual,
                    candidates: [{ id: "picked", uri: avatar, score: 1, width: 512, height: 680 }],
                    selectedCandidateId: "picked",
                    status: "Completed",
                    createdAt: Date.now()
                });
            }

            setCreated({ id: characterId, name: newCharacter.name, avatar });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save character");
        } finally {
            setSaving(false);
        }
    };

    /* ---------------- First message ---------------- */
    if (created) {
        return (
            <div className="cc">
                <div className="cc-first">
                    <div className="cc-first-head">
                        <div className="cc-first-avatar">
                            {created.avatar ? <img src={created.avatar} alt={created.name} /> : <span>{created.name.charAt(0)}</span>}
                        </div>
                        <div>
                            <h2>{created.name} is ready</h2>
                            <p>{tagline}</p>
                        </div>
                    </div>
                    <div className="cc-first-chat">
                        <div className="cc-first-msg">{answers.opening.trim() || openingLine(answers)}</div>
                    </div>
                    <div className="cc-first-actions">
                        <button className="cc-btn primary" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(created.id)}`)}>
                            <span className="material-symbols-outlined" aria-hidden="true">chat_bubble</span>
                            Reply to {created.name}
                        </button>
                        <button className="cc-btn secondary" onClick={() => navigate(`/characters/${created.id}`)}>
                            View profile
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const renderOptions = () => {
        if (step === "about" || step === "social" || step === "story" || step === "opening") {
            const field = step === "about" ? "about" : step === "social" ? "social" : step === "story" ? "story" : "opening";
            const placeholder =
                step === "about"
                    ? "In detail: how they look, how they speak, what they want, what they hide, the habits that make them recognisable."
                    : step === "social"
                      ? "What they do for a living, who they are close to, how they come across to strangers."
                      : step === "story"
                        ? "The part of their life that still shapes them today."
                        : "The first line they would send you. One or two sentences is enough.";
            return (
                <div className="cc-field">
                    <label className="cc-label" htmlFor={field}>
                        {step === "about" ? "Detailed description" : step === "social" ? "Social life" : step === "story" ? "Backstory" : "Opening message"}
                        {step !== "about" && <span className="cc-optional"> optional</span>}
                    </label>
                    <textarea
                        id={field}
                        className="cc-textarea"
                        rows={step === "opening" ? 3 : 6}
                        maxLength={1200}
                        value={answers[field]}
                        onChange={(e) => setAnswers((a) => ({ ...a, [field]: e.target.value }))}
                        placeholder={placeholder}
                        autoFocus
                    />
                    <div className="cc-desc-foot">
                        <span>{step === "about" ? "Required — at least a sentence." : "Optional, but it makes them real."}</span>
                        <span>{answers[field].length}/1200</span>
                    </div>
                </div>
            );
        }

        if (step === "image") {
            const onUpload = (file: File) => {
                const reader = new FileReader();
                reader.onload = () => setAnswers((a) => ({ ...a, uploadedImage: String(reader.result || "") }));
                reader.readAsDataURL(file);
            };
            return (
                <div className="cc-field">
                    <div className="cc-image-modes">
                        <button
                            className={`cc-image-mode ${answers.imageMode === "generate" ? "selected" : ""}`}
                            onClick={() => setAnswers((a) => ({ ...a, imageMode: "generate" }))}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                            <strong>Generate from a description</strong>
                            <span>We draw the portrait from your choices and the text below.</span>
                        </button>
                        <button
                            className={`cc-image-mode ${answers.imageMode === "upload" ? "selected" : ""}`}
                            onClick={() => setAnswers((a) => ({ ...a, imageMode: "upload" }))}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">upload</span>
                            <strong>Upload a picture</strong>
                            <span>Use an image you already have and keep building on it.</span>
                        </button>
                    </div>

                    {answers.imageMode === "generate" && (
                        <div className="cc-desc">
                            <label className="cc-label" htmlFor="imagePrompt">
                                What should the portrait show? <span className="cc-optional">optional</span>
                            </label>
                            <textarea
                                id="imagePrompt"
                                className="cc-textarea"
                                rows={3}
                                maxLength={400}
                                value={answers.imagePrompt}
                                onChange={(e) => setAnswers((a) => ({ ...a, imagePrompt: e.target.value }))}
                                placeholder="Half-body portrait, soft window light, looking straight at the camera."
                            />
                            <div className="cc-desc-foot">
                                <span>Your choices above are always included.</span>
                                <span>{answers.imagePrompt.length}/400</span>
                            </div>
                        </div>
                    )}

                    {answers.imageMode === "upload" && (
                        <div className="cc-desc">
                            <label className="cc-label" htmlFor="portrait-upload">
                                Choose an image
                            </label>
                            <input
                                id="portrait-upload"
                                className="cc-input"
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) onUpload(file);
                                }}
                            />
                            {answers.uploadedImage && (
                                <div className="cc-upload-preview">
                                    <img src={answers.uploadedImage} alt="Uploaded portrait" />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            );
        }

        if (step === "name") {
            return (
                <div className="cc-field">
                    <label htmlFor="name">Name</label>
                    <input
                        id="name"
                        className="cc-input cc-input-lg"
                        value={answers.name}
                        onChange={(e) => setAnswers((a) => ({ ...a, name: e.target.value }))}
                        placeholder="Type a name"
                        autoFocus
                    />
                    <div className="cc-chips" style={{ marginTop: 12 }}>
                        {NAME_IDEAS.map((n) => (
                            <button key={n} className={`cc-chip ${answers.name === n ? "selected" : ""}`} onClick={() => setAnswers((a) => ({ ...a, name: n }))}>
                                {n}
                            </button>
                        ))}
                    </div>

                    <div className="cc-desc">
                        <label className="cc-label" htmlFor="description">
                            Describe them <span className="cc-optional">optional</span>
                        </label>
                        <textarea
                            id="description"
                            className="cc-textarea"
                            rows={4}
                            maxLength={400}
                            value={answers.description}
                            onChange={(e) => setAnswers((a) => ({ ...a, description: e.target.value }))}
                            placeholder="In your own words: what they look like, how they carry themselves, the one detail that makes them them."
                        />
                        <div className="cc-desc-foot">
                            <span>This goes straight into the portrait prompt.</span>
                            <span>{answers.description.length}/400</span>
                        </div>
                    </div>
                </div>
            );
        }

        const list: Option[] =
            step === "style" ? STYLES :
            step === "origin" ? ORIGINS :
            step === "age" ? AGES :
            step === "hair" ? HAIR_STYLES :
            step === "hairColor" ? HAIR_COLORS :
            step === "look" ? LOOKS :
            step === "trait" ? TRAITS :
            step === "voice" ? VOICES :
            step === "background" ? BACKGROUNDS :
            INTERESTS;

        const selected = step === "interests" ? answers.interests : (answers[step] as string);
        const isOn = (id: string) => (Array.isArray(selected) ? selected.includes(id) : selected === id);

        return (
            <div className="cc-portraits">
                {list.map((o) => (
                    <button
                        key={o.id}
                        className={`cc-portrait ${isOn(o.id) ? "selected" : ""}`}
                        onClick={() => (step === "interests" ? toggleInterest(o.id, o.img) : pick(o.id, o.img))}
                    >
                        <img src={o.img} alt={o.label} loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = "0"; }} />
                        <div className="cc-portrait-label">
                            <strong>{o.label}</strong>
                            {o.sub && <span>{o.sub}</span>}
                        </div>
                        {isOn(o.id) && <span className="cc-portrait-tick"><span className="material-symbols-outlined">check</span></span>}
                    </button>
                ))}
            </div>
        );
    };

    return (
        <div className="cc">
            <div className="cc-head">
                <div className="cc-head-left">
                    <button className="cc-back" onClick={() => (stepIndex === 0 ? navigate("/home") : goBack())} aria-label="Back">
                        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
                    </button>
                    <div>
                        <div className="cc-eyebrow">New character</div>
                        <h1>{question.title}</h1>
                    </div>
                </div>
                <div className="cc-steps">
                    <span className="cc-step-dot active">{stepIndex + 1} / {STEP_ORDER.length}</span>
                </div>
            </div>

            <div className="cc-body">
                <div className="cc-stage">
                    <p className="cc-step-sub">{question.sub}</p>
                    {renderOptions()}
                    {error && <div className="cc-error">{error}</div>}
                </div>

                <aside className="cc-preview">
                    <div className="cc-preview-media">
                        {portrait ? <img src={portrait} alt={previewName} /> : <div className="cc-preview-initials">{previewName.charAt(0)}</div>}
                    </div>
                    <div className="cc-preview-body">
                        <div className="cc-preview-name">{previewName}</div>
                        <div className="cc-preview-tag">{tagline}</div>
                        <div className="cc-preview-meta">
                            {answers.age && <span>{answers.age}</span>}
                            {answers.style && <span>{labelOf(STYLES, answers.style)}</span>}
                            {answers.hairColor && <span>{labelOf(HAIR_COLORS, answers.hairColor)}</span>}
                            {answers.voice && <span>{answers.voice} voice</span>}
                        </div>
                        <div className="cc-preview-traits">
                            {[answers.trait, answers.look].filter(Boolean).map((t) => <span key={t}>{t}</span>)}
                            {answers.interests.slice(0, 3).map((i) => <span key={i}>{labelOf(INTERESTS, i)}</span>)}
                        </div>
                        <div className="cc-preview-foot">Step {stepIndex + 1} of {STEP_ORDER.length}</div>
                    </div>
                </aside>
            </div>

            <div className="cc-foot">
                <div className="cc-foot-left">
                    {stepIndex > 0 && <button className="cc-btn secondary" onClick={goBack}>Back</button>}
                </div>
                <div className="cc-foot-actions">
                    <button className="cc-btn primary" onClick={goNext} disabled={!canContinue || saving || generating}>
                        {generating ? "Drawing their portrait..." : saving ? "Creating..." : stepIndex === STEP_ORDER.length - 1 ? "Create character" : "Next"}
                    </button>
                </div>
            </div>
        </div>
    );
}
