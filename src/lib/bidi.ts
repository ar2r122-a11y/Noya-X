/**
 * The story and the world are written by the engine in English, and the
 * character's name is dropped into those sentences. On an Arabic page a bare
 * Arabic name inside an English line pulls the whole line around it, so the
 * name is wrapped in a first-strong isolate: the sentence stays English and
 * the name still reads right to left.
 */
const FSI = "\u2068";
const PDI = "\u2069";

export function isolateName(text: string | undefined, name: string | undefined): string {
    if (!text) return "";
    if (!name) return text;
    return text.split(name).join(`${FSI}${name}${PDI}`);
}
