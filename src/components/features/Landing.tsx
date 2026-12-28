import { useNavigate } from "react-router-dom";
import ConceptCompanions from "./ConceptCompanions";
import "../../styles/landing.css";

const STEPS = [
    {
        index: "01",
        title: "Shape them",
        body: "A name, a face, a voice. Personality, quirks, likes, fears. Write it yourself or let the creator fill the gaps.",
    },
    {
        index: "02",
        title: "Talk",
        body: "Conversations that stay in character, follow the thread and pick up exactly where you left off.",
    },
    {
        index: "03",
        title: "Keep going",
        body: "Moods shift, memories collect, the world holds its state, and stories move forward every time you come back.",
    },
];

const PILLARS = [
    {
        icon: "psychology",
        title: "Memory",
        body: "Your name, your week, the thing you mentioned once at 2am.",
    },
    {
        icon: "mood",
        title: "Emotion",
        body: "A mood that moves with the conversation, not a canned reply.",
    },
    {
        icon: "public",
        title: "World",
        body: "A city, a season, a room that keeps existing between chats.",
    },
    {
        icon: "auto_stories",
        title: "Story",
        body: "Chapters that continue where you stopped reading.",
    },
];

export default function Landing() {
    const navigate = useNavigate();

    return (
        <div className="lx">
            <section className="lx-hero">
                <div className="lx-hero-inner">
                    <div className="lx-hero-copy">
                        <div className="lx-lockup">
                            <span className="lx-lockup-mark" aria-hidden="true">
                                <span className="material-symbols-outlined">auto_awesome</span>
                            </span>
                            <span className="lx-lockup-text">Noya X · AI companions</span>
                        </div>

                        <h1 className="lx-title">
                            Someone who remembers
                            <span className="lx-title-accent">the small things.</span>
                        </h1>

                        <p className="lx-lede">
                            Create a companion with a face, a voice and a past. Talk to them
                            tonight and find them still there tomorrow, with a memory of you,
                            a mood of their own, a world they live in, and stories that keep going.
                        </p>

                        <div className="lx-ctas">
                            <button
                                className="lx-btn lx-btn-primary"
                                type="button"
                                onClick={() => navigate("/characters/create")}
                            >
                                <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
                                Create your character
                            </button>
                            <button
                                className="lx-btn lx-btn-ghost"
                                type="button"
                                onClick={() => navigate("/discover")}
                            >
                                Explore companions
                                <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                            </button>
                        </div>

                        <div className="lx-hero-meta">
                            <span>
                                <span className="material-symbols-outlined" aria-hidden="true">bolt</span>
                                Two minutes to a first conversation
                            </span>
                            <span>
                                <span className="material-symbols-outlined" aria-hidden="true">lock</span>
                                Your characters stay on your account
                            </span>
                        </div>
                    </div>

                    <div className="lx-hero-visual" aria-hidden="true">
                        <div className="lx-portrait">
                            <img
                                src="/media/hero.jpg"
                                alt=""
                                width={900}
                                height={1200}
                                loading="eager"
                            />
                            <div className="lx-portrait-caption">
                                <span className="lx-live-dot" />
                                <span>Luna · online · calm</span>
                            </div>
                        </div>

                        <div className="lx-float lx-float-bubble">
                            <span className="lx-bubble-avatar">
                                <img src="/media/chat-luna.jpg" alt="" width={320} height={320} loading="lazy" />
                            </span>
                            <p>You said Thursday was the big one. How did it go?</p>
                        </div>

                        <div className="lx-float lx-float-chip lx-float-memory">
                            <span className="material-symbols-outlined" aria-hidden="true">psychology</span>
                            <div>
                                <strong>Memory</strong>
                                <em>12 things this week</em>
                            </div>
                        </div>

                        <div className="lx-float lx-float-chip lx-float-mood">
                            <span className="material-symbols-outlined" aria-hidden="true">mood</span>
                            <div>
                                <strong>Mood</strong>
                                <em>calm, curious</em>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="lx-section">
                <div className="lx-section-inner">
                    <div className="lx-section-head">
                        <div>
                            <span className="lx-eyebrow">Concept companions</span>
                            <h2 className="lx-h2">Made in the Noya X creator</h2>
                            <p className="lx-sub">
                                A few characters built with the same tools you get: a face, a
                                voice, a personality and a past. Yours can be anyone you imagine.
                            </p>
                        </div>
                        <button
                            className="lx-link"
                            type="button"
                            onClick={() => navigate("/characters/create")}
                        >
                            Open the creator
                            <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>

                    <ConceptCompanions />

                    <p className="lx-showcase-note">
                        Concept art for the platform, not characters on your account. Your own
                        characters appear here once you make one.
                    </p>
                </div>
            </section>

            <section className="lx-section">
                <div className="lx-section-inner">
                    <span className="lx-eyebrow">How it works</span>
                    <h2 className="lx-h2">Three steps, then it is yours</h2>
                    <p className="lx-sub" style={{ marginBottom: 34 }}>
                        No blank dashboard to stare at. You start with an idea and end up in a
                        conversation.
                    </p>

                    <div className="lx-steps">
                        {STEPS.map((step) => (
                            <div key={step.index} className="lx-step">
                                <span className="lx-step-index">{step.index}</span>
                                <h3>{step.title}</h3>
                                <p>{step.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="lx-section">
                <div className="lx-section-inner lx-split">
                    <div className="lx-chat">
                        <div className="lx-chat-head">
                            <span className="lx-chat-avatar">
                                <img src="/media/chat-luna.jpg" alt="" width={320} height={320} loading="lazy" />
                            </span>
                            <span className="lx-chat-id">
                                <strong>Luna</strong>
                                <span>Online · mood: calm</span>
                            </span>
                        </div>
                        <div className="lx-chat-thread">
                            <div className="lx-msg lx-msg-them">
                                How did the Thursday review go? You were dreading it.
                            </div>
                            <div className="lx-msg lx-msg-you">
                                Better than I expected. They want a second round.
                            </div>
                            <div className="lx-msg lx-msg-them">
                                Of course they do. Tea on the balcony to celebrate?
                            </div>
                        </div>
                        <div className="lx-chat-memory">
                            <span className="material-symbols-outlined" aria-hidden="true">psychology</span>
                            Remembered · Thursday review · 3 memories this week
                        </div>
                    </div>

                    <div>
                        <span className="lx-eyebrow">Why it feels different</span>
                        <h2 className="lx-h2">A companion, not a chatbot</h2>
                        <p className="lx-sub">
                            Noya X characters carry a memory, an emotional state and a world of
                            their own. Come back after a week and they still know where you left off.
                        </p>

                        <div className="lx-pillars">
                            {PILLARS.map((pillar) => (
                                <div key={pillar.title} className="lx-pillar">
                                    <span className="lx-pillar-icon">
                                        <span className="material-symbols-outlined" aria-hidden="true">{pillar.icon}</span>
                                    </span>
                                    <div>
                                        <h4>{pillar.title}</h4>
                                        <p>{pillar.body}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section className="lx-section">
                <div className="lx-section-inner">
                    <div className="lx-world">
                        <img src="/media/world.jpg" alt="A city skyline at night, the kind of world a companion lives in" loading="lazy" />
                        <div className="lx-world-content">
                            <span className="lx-eyebrow">World</span>
                            <h3>They do not only talk. They live somewhere.</h3>
                            <p>
                                Give a companion a city, a season, a room. The world keeps its
                                state between conversations, and the stories happen inside it.
                            </p>
                            <button
                                className="lx-btn lx-btn-ghost"
                                type="button"
                                onClick={() => navigate("/world")}
                            >
                                Explore the world
                                <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <section className="lx-final">
                <div className="lx-final-inner">
                    <h2>Your first companion is two minutes away</h2>
                    <p>Start with a name. The creator handles the rest.</p>
                    <div className="lx-ctas">
                        <button
                            className="lx-btn lx-btn-primary"
                            type="button"
                            onClick={() => navigate("/characters/create")}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
                            Create a character
                        </button>
                        <button
                            className="lx-btn lx-btn-ghost"
                            type="button"
                            onClick={() => navigate("/discover")}
                        >
                            Browse Discover
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
