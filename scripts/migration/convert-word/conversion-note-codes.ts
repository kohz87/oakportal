import type { ConversionNote } from "../../../src/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// The kinds of thing a conversion found, each once, as "part code" ("missing repeat-kind"): never their wording. A date pattern stands with it as a format code.
export function conversionNoteCodes(notes: readonly ConversionNote[]): string[] {
  return [...new Set(notes.map((note) => note.part + " " + note.code + (note.detail ? " [" + note.detail + "]" : "")))].sort();
}
