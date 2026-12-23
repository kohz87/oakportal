import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "./document-fonts";

const OTHER_NAMES: Record<string, FontKey> = { arimo: "arial", tinos: "times", times: "times" };

// The font of our list that a font name or a CSS font list means, by its first name; null for any other. The bundled names count too.
export function fontKeyOf(family: string): FontKey | null {
  const name = (family.split(",")[0] ?? "").replace(/["']|&quot;/g, "").trim().toLowerCase();
  const found = FONT_KEYS.find((key) => [DOCUMENT_FONTS[key].label, DOCUMENT_FONTS[key].family].some((one) => one.toLowerCase() === name));
  return found ?? (Object.hasOwn(OTHER_NAMES, name) ? OTHER_NAMES[name]! : null);
}
