import { readFontFile } from "./read-font-file";

export type NotoKey = "sans" | "tamil" | "sc" | "arabic" | "devanagari";

// Order matters: the first font that has a glyph wins. Devanagari comes before Noto Sans, which also covers that script
// but is kept for Latin (incl. Vietnamese); then Arabic, Tamil and Chinese/Japanese.
export const NOTO_ORDER: NotoKey[] = ["devanagari", "sans", "arabic", "tamil", "sc"];

const FILES: Record<NotoKey, string> = {
  sans: "NotoSans-Variable.ttf",
  tamil: "NotoSansTamil-Variable.ttf",
  sc: "NotoSansSC-Variable.ttf",
  arabic: "NotoSansArabic-Variable.ttf",
  devanagari: "NotoSansDevanagari-Variable.ttf",
};

// The bytes of a Noto font. Throws when no candidate folder has a readable file; callers treat that as
// "this font covers nothing" so a missing file never fails a PDF.
export function loadNotoBytes(key: NotoKey): Uint8Array {
  return readFontFile(FILES[key]);
}
