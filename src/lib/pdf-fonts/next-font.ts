import { FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";

// The fonts that stand in for one whose files are not on the server, the nearest look first.
const LIKE_IT: Record<FontKey, readonly FontKey[]> = {
  arial: ["calibri"],
  calibri: ["arial"],
  times: ["cambria", "georgia"],
  cambria: ["times", "georgia"],
  georgia: ["times", "cambria"],
};

// The font words in this one print in: itself when its files are there, else the next one that has them. null: there is none at all.
export function nextFont(key: FontKey, bundled: readonly FontKey[]): FontKey | null {
  return [key, ...LIKE_IT[key], ...FONT_KEYS].find((one) => bundled.includes(one)) ?? null;
}
