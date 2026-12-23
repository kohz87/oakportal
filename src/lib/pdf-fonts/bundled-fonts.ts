import { existsSync } from "node:fs";
import path from "node:path";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { FONT_FACES } from "./font-faces";
import { fontDirCandidates } from "./font-dir-candidates";

// The fonts of the list whose four files are all on this server: only these are offered to a person.
export function bundledFonts(): FontKey[] {
  const dirs = fontDirCandidates();
  return FONT_KEYS.filter((key) => FONT_FACES.every(({ file }) => dirs.some((dir) => existsSync(path.join(dir, DOCUMENT_FONTS[key].files + "-" + file + ".ttf")))));
}
