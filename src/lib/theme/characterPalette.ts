/**
 * Reads the character portrait and lifts a palette out of it, so the whole
 * interface takes its colour from the character rather than a fixed brand hue.
 */

export interface CharacterPalette {
    /** The colour the interface uses for accents: the most saturated tone found. */
    accent: string;
    /** A lighter companion tone for gradients and highlights. */
    light: string;
    /** The darkest tone, used as the base for surfaces. */
    deep: string;
    /** Text colour that stays readable on `deep`. */
    ink: string;
}

const FALLBACK: CharacterPalette = {
    accent: "#8a6b4f",
    light: "#d9c3a5",
    deep: "#2b2118",
    ink: "#f4efe7",
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
    return [h * 360, s, l];
}

function hsl(h: number, s: number, l: number): string {
    return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}

/** Buckets the pixels so one bright speck cannot win, then picks tones by role. */
export function paletteFromPixels(data: Uint8ClampedArray): CharacterPalette {
    const buckets = new Map<string, { r: number; g: number; b: number; n: number; sat: number; light: number }>();
    for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 200) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const [h, s, l] = rgbToHsl(r, g, b);
        if (l < 0.06 || l > 0.96) continue;
        const key = `${Math.round(h / 20)}-${Math.round(s * 6)}-${Math.round(l * 6)}`;
        const found = buckets.get(key);
        if (found) {
            found.r += r;
            found.g += g;
            found.b += b;
            found.n += 1;
        } else {
            buckets.set(key, { r, g, b, n: 1, sat: s, light: l });
        }
    }
    const groups = [...buckets.values()].map((bucket) => ({
        r: bucket.r / bucket.n,
        g: bucket.g / bucket.n,
        b: bucket.b / bucket.n,
        n: bucket.n,
        ...((): { h: number; s: number; l: number } => {
            const [h, s, l] = rgbToHsl(bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n);
            return { h, s, l };
        })(),
    }));
    if (!groups.length) return FALLBACK;

    const byWeight = [...groups].sort((a, b) => b.n - a.n);
    const totalPixels = byWeight.reduce((sum, group) => sum + group.n, 0);

    // Accent: saturated enough to read as a colour, but not a stray pixel.
    const accentGroup =
        [...groups]
            .filter((group) => group.s > 0.18 && group.l > 0.18 && group.l < 0.8)
            .sort((a, b) => b.n * (0.4 + b.s) - a.n * (0.4 + a.s))[0] ??
        byWeight[Math.min(1, byWeight.length - 1)];

    // Deep: the darkest common tone, so surfaces stay grounded in the image.
    const deepGroup =
        [...groups]
            .filter((group) => group.n > totalPixels * 0.02)
            .sort((a, b) => a.l - b.l)[0] ?? byWeight[byWeight.length - 1];

    const accentHsl = rgbToHsl(accentGroup.r, accentGroup.g, accentGroup.b);
    const deepHsl = rgbToHsl(deepGroup.r, deepGroup.g, deepGroup.b);

    const accent = hsl(accentHsl[0], Math.min(0.62, Math.max(0.3, accentHsl[1])), Math.min(0.62, Math.max(0.4, accentHsl[2])));
    const light = hsl(accentHsl[0], Math.min(0.5, Math.max(0.22, accentHsl[1] * 0.8)), 0.78);
    const deep = hsl(deepHsl[0], Math.min(0.34, deepHsl[1] * 0.7), Math.min(0.2, Math.max(0.1, deepHsl[2])));
    const ink = deepHsl[2] < 0.55 ? "#f6f1e9" : "#161310";

    return { accent, light, deep, ink };
}

export async function paletteFromImage(src: string): Promise<CharacterPalette> {
    if (typeof document === "undefined" || !src) return FALLBACK;
    try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
            const element = new Image();
            element.crossOrigin = "anonymous";
            element.onload = () => resolve(element);
            element.onerror = () => reject(new Error("image-load-failed"));
            element.src = src;
        });
        const canvas = document.createElement("canvas");
        canvas.width = 48;
        canvas.height = 48;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return FALLBACK;
        context.drawImage(image, 0, 0, 48, 48);
        const { data } = context.getImageData(0, 0, 48, 48);
        return paletteFromPixels(data);
    } catch {
        return FALLBACK;
    }
}

export function applyCharacterPalette(palette: CharacterPalette): void {
    const root = document.documentElement;
    root.style.setProperty("--char-1", palette.accent);
    root.style.setProperty("--char-2", palette.light);
    root.style.setProperty("--char-3", palette.deep);
    root.style.setProperty("--char-ink", palette.ink);
}
