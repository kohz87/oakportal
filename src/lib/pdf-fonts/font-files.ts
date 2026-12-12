import { readFileSync } from "node:fs";
import path from "node:path";
import { fontDirCandidates } from "./font-dir-candidates";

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

const cache = new Map<NotoKey, Uint8Array>();

// Reads a Noto font once per process. Throws when no candidate folder has a readable file; callers treat that as
// "this font covers nothing" so a missing file never fails a PDF.
export function loadNotoBytes(key: NotoKey): Uint8Array {
  const hit = cache.get(key);
  if (hit) return hit;
  let lastError: unknown = null;
  for (const dir of fontDirCandidates()) {
    try {
      const bytes = new Uint8Array(readFileSync(path.join(dir, FILES[key])));
      cache.set(key, bytes);
      return bytes;
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error("Font file " + FILES[key] + " not found or unreadable: " + (lastError instanceof Error ? lastError.message : String(lastError)));
}
