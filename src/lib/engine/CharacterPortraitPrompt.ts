/**
 * Builds the portrait prompt from the eleven answers of the creation flow.
 * Everything the user picked goes in, in the order it was picked, so the
 * generated face is the one they built rather than a generic companion.
 */

export interface PortraitAnswers {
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
}

const STYLE_PROMPT: Record<string, string> = {
    realistic: "photorealistic editorial portrait, natural skin texture, 50mm lens, shallow depth of field",
    anime: "clean anime illustration, cel shading, crisp line work, expressive eyes",
    painterly: "painterly digital portrait, visible brush strokes, soft edges, muted highlights",
};

const ORIGIN_PROMPT: Record<string, string> = {
    mediterranean: "Mediterranean features, olive skin, dark wavy hair",
    northern: "Northern European features, fair skin, light eyes",
    eastern: "East Asian features, straight dark hair",
};

const AGE_PROMPT: Record<string, string> = {
    "22": "in her early twenties",
    "32": "in her early thirties",
    "45": "in her forties",
};

const LOOK_PROMPT: Record<string, string> = {
    calm: "calm relaxed expression, soft gaze",
    sharp: "sharp confident expression, direct gaze",
    warm: "warm friendly expression, slight smile",
    mysterious: "mysterious half-lit expression, shadow across one side",
    playful: "playful expression, raised eyebrow, hint of a smirk",
    elegant: "elegant poised expression, refined features",
};

const BACKGROUND_PROMPT: Record<string, string> = {
    city: "blurred neon city lights behind",
    academy: "blurred old library shelves behind",
    coast: "blurred dusk coastline behind",
};

export interface PortraitPrompt {
    prompt: string;
    negativePrompt: string;
}

export function buildPortraitPrompt(answers: Partial<PortraitAnswers>): PortraitPrompt {
    const style = STYLE_PROMPT[answers.style ?? "realistic"] ?? STYLE_PROMPT.realistic;
    const origin = ORIGIN_PROMPT[answers.origin ?? ""] ?? "";
    const age = AGE_PROMPT[String(answers.age ?? "")] ?? "";
    const look = LOOK_PROMPT[answers.look ?? "calm"] ?? LOOK_PROMPT.calm;
    const hair = [answers.hairColor, answers.hair].filter(Boolean).join(" ");
    const background = BACKGROUND_PROMPT[answers.background ?? ""] ?? "";
    const interest = (answers.interests ?? []).length ? String((answers.interests ?? [])[0]) : "";
    const name = answers.name?.trim();
    const description = answers.description?.trim();

    // When the user wrote their own description, it wins: the flow answers only
    // fill the gaps it leaves, so a scar or grey eyes are not overwritten by a
    // picked hair colour.
    const subject = description
        ? `head-and-shoulders portrait of one person. ${description}`
        : [
              "head-and-shoulders portrait of one person",
              age,
              origin,
              hair ? `${hair} hair` : "",
              look,
              name ? `named ${name}` : "",
          ]
              .filter(Boolean)
              .join(", ");

    const mood = [
        "deep violet and indigo palette",
        "soft studio light with a cool rim light",
        "dark cinematic background",
        description ? "" : background,
        description ? "" : interest ? `subtle hint of ${interest}` : "",
        description ? "" : "plain dark modern clothing, covered shoulders",
        "centred composition, facing camera",
        "respectful editorial tone",
    ]
        .filter(Boolean)
        .join(", ");

    // The user's own words come first: they describe the face they have in mind,
    // and the flow answers fill in what they left out.
    const prompt = [
        description ? `Follow this description exactly, it overrides every style choice: ${description}.` : "",
        `${subject}.`,
        `${style}.`,
        `${mood}.`,
    ]
        .filter(Boolean)
        .join(" ");

    const negativePrompt = [
        "text",
        "watermark",
        "signature",
        "logo",
        "multiple people",
        "extra limbs",
        "deformed hands",
        "blurry face",
        "cropped head",
        "nsfw",
        "nudity",
        "lingerie",
        "suggestive pose",
        "body-focused framing",
        "child",
    ].join(", ");

    return { prompt: prompt.replace(/\s+/g, " ").trim(), negativePrompt };
}
