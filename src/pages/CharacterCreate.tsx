import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CREATE_STRINGS, createLangFrom, num } from "../lib/createStrings";
import { useAppStore, Character } from "../lib/state/CharacterStore";
import { useStoryStore } from "../lib/state/StoryStore";
import { generatePortrait } from "../lib/engine/PortraitGenerator";
import { CharacterEngineClient } from "../lib/engine/CharacterEngineClient";
import { initialsAvatar } from "../lib/avatarFallback";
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

type Option = { id: string; img: string; writes?: string };

const IMG = (name: string) => `/media/cc/cc-${name}.jpg`;

const STYLES: Option[] = [
    { id: "realistic", img: IMG("style-realistic") },
    { id: "anime", img: IMG("style-anime") },
    { id: "painterly", img: IMG("style-painterly") }
];

const ORIGINS: Option[] = [
    { id: "mediterranean", img: IMG("origin-mediterranean") },
    { id: "northern", img: IMG("origin-northern") },
    { id: "eastern", img: IMG("origin-east") }
];

const AGES: Option[] = [
    { id: "22", img: IMG("age-young") },
    { id: "32", img: IMG("age-adult") },
    { id: "45", img: IMG("age-mature") }
];

const HAIR_STYLES: Option[] = [
    { id: "long straight", img: IMG("hair-straight") },
    { id: "wavy", img: IMG("hair-wavy") },
    { id: "bob", img: IMG("hair-bob") },
    { id: "curly", img: IMG("hair-curly") },
    { id: "braided", img: IMG("hair-braided") },
    { id: "ponytail", img: IMG("hair-ponytail") }
];

const HAIR_COLORS: Option[] = [
    { id: "black", img: IMG("color-black") },
    { id: "brown", img: IMG("color-brown") },
    { id: "auburn", img: IMG("color-auburn") },
    { id: "blonde", img: IMG("color-blonde") },
    { id: "silver", img: IMG("color-silver") },
    { id: "violet", img: IMG("color-violet") }
];

const LOOKS: Option[] = [
    { id: "calm", img: IMG("look-calm") },
    { id: "sharp", img: IMG("look-sharp") },
    { id: "warm", img: IMG("look-warm") },
    { id: "mysterious", img: IMG("look-mysterious") },
    { id: "playful", img: IMG("look-playful") },
    { id: "elegant", img: IMG("look-elegant") }
];

const TRAITS: Option[] = [
    { id: "Loyal", img: IMG("trait-loyal") },
    { id: "Curious", img: IMG("trait-curious") },
    { id: "Bold", img: IMG("trait-bold") },
    { id: "Gentle", img: IMG("trait-gentle") },
    { id: "Witty", img: IMG("trait-witty") },
    { id: "Stoic", img: IMG("trait-stoic") }
];

const VOICES: Option[] = [
    { id: "soft", img: IMG("voice-soft") },
    { id: "playful", img: IMG("voice-playful") },
    { id: "direct", img: IMG("voice-direct") },
    { id: "low", img: IMG("voice-low") }
];

const BACKGROUNDS: Option[] = [
    { id: "city", img: IMG("bg-city") },
    { id: "academy", img: IMG("bg-academy") },
    { id: "coast", img: IMG("bg-coast") }
];

const INTERESTS: Option[] = [
    { id: "books", img: IMG("interest-books") },
    { id: "music", img: IMG("interest-music") },
    { id: "travel", img: IMG("interest-travel") },
    { id: "art", img: IMG("interest-art") },
    { id: "technology", img: IMG("interest-tech") },
    { id: "nature", img: IMG("interest-nature") }
];

const STEP_ORDER: StepId[] = [
    "style", "origin", "age", "hair", "hairColor", "look", "trait", "voice", "background", "interests", "name",
    "about", "social", "story", "opening", "image"
];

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

/** Stable per-name seed, so the same name always gets the same colour. */
const characterIdSeed = (name: string) => `character-${name.trim().toLowerCase()}`;

export default function CharacterCreate() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const lang = createLangFrom(searchParams);
    const t = CREATE_STRINGS[lang];
    /** The label a person reads for a stored id, in their language. */
    const copyOf = (list: string, id: string) => t.options[list]?.[id] ?? { label: id };
    /** Stored technical fields stay English: the portrait model reads them. */
    const storedLabel = (list: string, id: string) =>
        CREATE_STRINGS.en.options[list]?.[id]?.label ?? id;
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

    const previewName = answers.name.trim() || t.eyebrow;

    /** What the card says under the name. Built from the same words the user picked. */
    const tagline = useMemo(
        () =>
            t.tagline({
                trait: answers.trait ? copyOf("trait", answers.trait).label : "",
                look: answers.look ? copyOf("look", answers.look).label : "",
                background: answers.background ? copyOf("background", answers.background).label : "",
                voice: answers.voice ? copyOf("voice", answers.voice).label : "",
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [answers, lang]
    );

    /** The line the character opens with when the owner leaves it empty. */
    const openingLine = (a: Answers) => t.openingFor(a.trait);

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
                `${storedLabel("style", answers.style)} portrait`,
                `${storedLabel("hairColor", answers.hairColor)} ${answers.hair} hair`,
                `${storedLabel("look", answers.look)} expression`,
                storedLabel("origin", answers.origin),
                `${answers.age} years old`
            ].filter(Boolean).join(", ");

            await charEngine.createCharacter({
                name: answers.name.trim(),
                title: answers.name.trim(),
                biography: [answers.story.trim(), copyOf("background", answers.background).label].filter(Boolean).join(" — "),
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
                interests: answers.interests.map((i) => copyOf("interests", i).label),
                likes: [],
                dislikes: [],
                background: [answers.story.trim(), answers.social.trim(), copyOf("background", answers.background).label].filter(Boolean).join("\n"),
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
            // A character with no picture showed an empty square everywhere.
            // When generation fails, the name still makes a real image.
            const avatar = generated ?? portrait ?? initialsAvatar(answers.name.trim(), characterIdSeed(answers.name));

            const aggregates = await charEngine.getActiveCharacters();
            const createdAggregate = aggregates.find((a) => a.getName() === answers.name.trim());
            const characterId = createdAggregate?.getId().getValue() || `char-${Date.now()}`;

            const newCharacter: Character = {
                id: characterId,
                name: answers.name.trim(),
                title: answers.name.trim(),
                description: answers.about.trim() || copyOf("background", answers.background).label,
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
                    interests: answers.interests.map((i) => copyOf("interests", i).label),
                    likes: [],
                    dislikes: [],
                    background: [answers.story.trim(), answers.social.trim(), copyOf("background", answers.background).label].filter(Boolean).join("\n"),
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
            <div className="cc" dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="cc-first">
                    <div className="cc-first-head">
                        <div className="cc-first-avatar">
                            {created.avatar ? <img src={created.avatar} alt={created.name} /> : <span>{created.name.charAt(0)}</span>}
                        </div>
                        <div>
                            <h2>{t.readyTitle(created.name)}</h2>
                            <p>{tagline}</p>
                        </div>
                    </div>
                    <div className="cc-first-chat">
                        <div className="cc-first-msg">{answers.opening.trim() || openingLine(answers)}</div>
                    </div>
                    <div className="cc-first-actions">
                        <button className="cc-btn primary" onClick={() => navigate(`/chat?characterId=${encodeURIComponent(created.id)}`)}>
                            <span className="material-symbols-outlined" aria-hidden="true">chat_bubble</span>
                            {t.replyTo(created.name)}
                        </button>
                        <button className="cc-btn secondary" onClick={() => navigate(`/characters/${created.id}`)}>
                            {t.viewProfile}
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
                    ? t.aboutPlaceholder
                    : step === "social"
                      ? t.socialPlaceholder
                      : step === "story"
                        ? t.storyPlaceholder
                        : t.openingPlaceholder;
            return (
                <div className="cc-field">
                    <label className="cc-label" htmlFor={field}>
                        {step === "about" ? t.aboutLabel : step === "social" ? t.socialLabel : step === "story" ? t.storyLabel : t.openingLabel}
                        {step !== "about" && <span className="cc-optional"> {t.optional}</span>}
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
                        <span>{step === "about" ? t.requiredHint : t.optionalHint}</span>
                        <span>{num(answers[field].length, lang)}/{num(1200, lang)}</span>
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
                            <strong>{t.imageGenerateTitle}</strong>
                            <span>{t.imageGenerateSub}</span>
                        </button>
                        <button
                            className={`cc-image-mode ${answers.imageMode === "upload" ? "selected" : ""}`}
                            onClick={() => setAnswers((a) => ({ ...a, imageMode: "upload" }))}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">upload</span>
                            <strong>{t.imageUploadTitle}</strong>
                            <span>{t.imageUploadSub}</span>
                        </button>
                    </div>

                    {answers.imageMode === "generate" && (
                        <div className="cc-desc">
                            <label className="cc-label" htmlFor="imagePrompt">
                                {t.portraitPromptLabel} <span className="cc-optional">{t.optional}</span>
                            </label>
                            <textarea
                                id="imagePrompt"
                                className="cc-textarea"
                                rows={3}
                                maxLength={400}
                                value={answers.imagePrompt}
                                onChange={(e) => setAnswers((a) => ({ ...a, imagePrompt: e.target.value }))}
                                placeholder={t.portraitPromptPlaceholder}
                            />
                            <div className="cc-desc-foot">
                                <span>{t.portraitNote}</span>
                                <span>{num(answers.imagePrompt.length, lang)}/{num(400, lang)}</span>
                            </div>
                        </div>
                    )}

                    {answers.imageMode === "upload" && (
                        <div className="cc-desc">
                            <label className="cc-label" htmlFor="portrait-upload">
                                {t.chooseImage}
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
                                    <img src={answers.uploadedImage} alt={t.imageUploadTitle} />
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
                    <label htmlFor="name">{t.steps.name.title}</label>
                    <input
                        id="name"
                        className="cc-input cc-input-lg"
                        value={answers.name}
                        onChange={(e) => setAnswers((a) => ({ ...a, name: e.target.value }))}
                        placeholder={t.namePlaceholder}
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
                            {t.describeThem} <span className="cc-optional">{t.optional}</span>
                        </label>
                        <textarea
                            id="description"
                            className="cc-textarea"
                            rows={4}
                            maxLength={400}
                            value={answers.description}
                            onChange={(e) => setAnswers((a) => ({ ...a, description: e.target.value }))}
                            placeholder={t.descriptionPlaceholder}
                        />
                        <div className="cc-desc-foot">
                            <span>{t.portraitNote}</span>
                            <span>{num(answers.description.length, lang)}/{num(400, lang)}</span>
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
                        <img src={o.img} alt={copyOf(step, o.id).label} loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = "0"; }} />
                        <div className="cc-portrait-label">
                            <strong>{copyOf(step, o.id).label}</strong>
                            {copyOf(step, o.id).sub && <span>{copyOf(step, o.id).sub}</span>}
                        </div>
                        {isOn(o.id) && <span className="cc-portrait-tick"><span className="material-symbols-outlined">check</span></span>}
                    </button>
                ))}
            </div>
        );
    };

    return (
        <div className="cc" dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="cc-head">
                <div className="cc-head-left">
                    <button className="cc-back" onClick={() => (stepIndex === 0 ? navigate("/home") : goBack())} aria-label={t.back}>
                        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
                    </button>
                    <div>
                        <div className="cc-eyebrow">{t.eyebrow}</div>
                        <h1>{t.steps[step].title}</h1>
                    </div>
                </div>
                <div className="cc-steps">
                    {/* Numbers stay left-to-right even on a right-to-left page. */}
                    <span className="cc-step-dot active" dir="ltr">
                        {num(stepIndex + 1, lang)} / {num(STEP_ORDER.length, lang)}
                    </span>
                </div>
            </div>

            <div className="cc-body">
                <div className="cc-stage">
                    <p className="cc-step-sub">{t.steps[step].sub}</p>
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
                            {answers.age && <span>{num(answers.age, lang)}</span>}
                            {answers.style && <span>{copyOf("style", answers.style).label}</span>}
                            {answers.hairColor && <span>{copyOf("hairColor", answers.hairColor).label}</span>}
                            {answers.voice && <span>{t.voiceTag(copyOf("voice", answers.voice).label)}</span>}
                        </div>
                        <div className="cc-preview-traits">
                            {answers.trait && <span>{copyOf("trait", answers.trait).label}</span>}
                            {answers.look && <span>{copyOf("look", answers.look).label}</span>}
                            {answers.interests.slice(0, 3).map((i) => <span key={i}>{copyOf("interests", i).label}</span>)}
                        </div>
                        <div className="cc-preview-foot">{t.previewStep(stepIndex + 1, STEP_ORDER.length)}</div>
                    </div>
                </aside>
            </div>

            <div className="cc-foot">
                <div className="cc-foot-left">
                    {stepIndex > 0 && <button className="cc-btn secondary" onClick={goBack}>{t.back}</button>}
                </div>
                <div className="cc-foot-actions">
                    <button className="cc-btn primary" onClick={goNext} disabled={!canContinue || saving || generating}>
                        {generating ? t.drawing : saving ? t.creating : stepIndex === STEP_ORDER.length - 1 ? t.create : t.next}
                    </button>
                </div>
            </div>
        </div>
    );
}
