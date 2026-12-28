import { RemoteImageProviderAdapter } from "@nova-x-ai/image";
import { buildPortraitPrompt, type PortraitAnswers } from "./CharacterPortraitPrompt";

/**
 * Generates the character portrait through the provider chain and shrinks it
 * before it is stored, so a saved character costs tens of kilobytes instead of
 * hundreds and localStorage does not fill up after a dozen characters.
 */

const STORE_MAX_WIDTH = 512;
const STORE_MAX_HEIGHT = 680;

function loadImage(uri: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("portrait-load-failed"));
        image.src = uri;
    });
}

async function downscale(uri: string): Promise<string> {
    const image = await loadImage(uri);
    // The free tier stamps a small credit line in the bottom corner; drop that
    // strip while we resize so the saved portrait is only the portrait.
    const sourceHeight = Math.max(1, Math.round(image.height * 0.945));
    // Centre-crop to the portrait ratio first, so a square render is not squashed.
    const targetRatio = STORE_MAX_WIDTH / STORE_MAX_HEIGHT;
    let sourceWidth = image.width;
    let sourceX = 0;
    let cropHeight = sourceHeight;
    if (sourceWidth / cropHeight > targetRatio) {
        sourceWidth = Math.round(cropHeight * targetRatio);
        sourceX = Math.round((image.width - sourceWidth) / 2);
    } else {
        cropHeight = Math.round(sourceWidth / targetRatio);
    }
    const scale = Math.min(STORE_MAX_WIDTH / sourceWidth, STORE_MAX_HEIGHT / cropHeight, 1);
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(cropHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return uri;
    context.drawImage(image, sourceX, 0, sourceWidth, cropHeight, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.82);
}

async function toDataUri(uri: string): Promise<string | null> {
    if (uri.startsWith("data:")) return uri;
    try {
        const response = await fetch(uri);
        const blob = await response.blob();
        return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

export interface GeneratedPortrait {
    dataUri: string;
    provider: string;
}

export async function generatePortrait(
    answers: Partial<PortraitAnswers>,
    options: { referenceImage?: string | null; prompt?: string } = {}
): Promise<GeneratedPortrait | null> {
    const { prompt, negativePrompt } = buildPortraitPrompt(answers);
    const providerId = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_IMAGE_PROVIDER ?? "cloudflare") as
        | "auto"
        | "cloudflare"
        | "eroq"
        | "google"
        | "pollinations";

    const reference = options.referenceImage ? await toDataUri(options.referenceImage) : null;
    const adapter = new RemoteImageProviderAdapter({
        providerId: reference ? "google" : providerId,
        referenceImage: reference ?? undefined,
    });
    const result = await adapter.executeGeneration({
        imageId: `portrait-${Date.now()}`,
        prompt: options.prompt ?? prompt,
        negativePrompt,
        width: 768,
        height: 1024,
        seed: null,
        candidateCount: 1,
        mode: "text-to-image",
    });

    const candidate = result.candidates[0];
    if (!result.success || !candidate) return null;

    try {
        return { dataUri: await downscale(candidate.uri), provider: result.providerId };
    } catch {
        return { dataUri: candidate.uri, provider: result.providerId };
    }
}
