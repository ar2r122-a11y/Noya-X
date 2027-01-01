/**
 * A picture for a character who has none.
 *
 * Portrait generation can fail (no credits, a provider hiccup, a picture the
 * model refuses), and a character with no image used to show an empty coloured
 * square everywhere. This builds a real image out of the name instead, so the
 * avatar slot always has something to show.
 */

/** The letter to put in the circle: the first letter or digit of the name. */
function initialOf(name: string): string {
    const cleaned = (name || "").trim();
    const match = cleaned.match(/[\p{L}\p{N}]/u);
    return (match ? match[0] : "?").toUpperCase();
}

/** A stable hue for a name, so the same character keeps the same colour. */
function hueOf(seed: string): number {
    let hash = 0;
    for (const char of seed || "noya") {
        hash = (hash * 31 + char.codePointAt(0)!) % 100000;
    }
    return hash % 360;
}

export function initialsAvatar(name: string, seed?: string | null): string {
    const letter = initialOf(name);
    const hue = hueOf(seed || name || "noya");
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="hsl(${hue},62%,46%)"/>` +
        `<stop offset="1" stop-color="hsl(${(hue + 42) % 360},58%,26%)"/>` +
        `</linearGradient></defs>` +
        `<rect width="128" height="128" fill="url(#g)"/>` +
        `<text x="64" y="68" text-anchor="middle" dominant-baseline="middle" ` +
        `font-family="system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif" ` +
        `font-size="62" font-weight="600" fill="#ffffff">${letter}</text>` +
        `</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** The picture to show for a character: theirs when there is one, initials when not. */
export function avatarFor(name: string, avatarUri?: string | null, seed?: string | null): string {
    const given = (avatarUri || "").trim();
    return given || initialsAvatar(name, seed);
}
