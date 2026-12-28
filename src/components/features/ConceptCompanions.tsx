import { useNavigate } from "react-router-dom";
import "../../styles/landing.css";

export interface ConceptCompanion {
    name: string;
    role: string;
    tags: string[];
    image: string;
}

/**
 * Concept companions. Presentation-only: nothing here is on the user's
 * account, so every card routes to the creator instead of opening a character.
 * Photography: Pexels (free license), see docs/media-credits.md.
 */
export const CONCEPT_COMPANIONS: ConceptCompanion[] = [
    {
        name: "Aria",
        role: "Sings in a bar you can almost hear",
        tags: ["Music", "Night owl"],
        image: "/media/companion-aria.jpg",
    },
    {
        name: "Zara",
        role: "Writing the novel you keep meaning to start",
        tags: ["Writing", "Warm"],
        image: "/media/companion-zara.jpg",
    },
    {
        name: "Kai",
        role: "Quiet architect with strong opinions about cities",
        tags: ["Design", "Dry wit"],
        image: "/media/companion-kai.jpg",
    },
    {
        name: "Mira",
        role: "Photographer chasing neon and last trains",
        tags: ["Travel", "Curious"],
        image: "/media/companion-mira.jpg",
    },
    {
        name: "Luna",
        role: "Talks until 2am, remembers all of it",
        tags: ["Late talks", "Calm"],
        image: "/media/companion-luna.jpg",
    },
    {
        name: "Yuna",
        role: "Reads poetry out loud when the city gets loud",
        tags: ["Poetry", "Gentle"],
        image: "/media/companion-yuna.jpg",
    },
];

export default function ConceptCompanions({ limit }: { limit?: number }) {
    const navigate = useNavigate();
    const companions = typeof limit === "number" ? CONCEPT_COMPANIONS.slice(0, limit) : CONCEPT_COMPANIONS;

    return (
        <div className="lx-grid">
            {companions.map((concept) => (
                <button
                    key={concept.name}
                    type="button"
                    className="lx-card"
                    onClick={() => navigate("/characters/create")}
                    aria-label={`Create a companion like ${concept.name}`}
                >
                    <div className="lx-card-media">
                        <img
                            src={concept.image}
                            alt={`${concept.name}, a concept companion`}
                            width={900}
                            height={1200}
                            loading="lazy"
                        />
                    </div>
                    <div className="lx-card-body">
                        <span className="lx-card-name">{concept.name}</span>
                        <span className="lx-card-role">{concept.role}</span>
                        <div className="lx-card-tags">
                            {concept.tags.map((tag) => (
                                <span key={tag} className="lx-tag">{tag}</span>
                            ))}
                        </div>
                        <span className="lx-card-cta">
                            Create someone like {concept.name}
                            <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                        </span>
                    </div>
                </button>
            ))}
        </div>
    );
}
