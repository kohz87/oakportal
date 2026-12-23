import type { ConversionReport } from "../../../src/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { countNoun } from "../../../src/lib/labels/count-noun";
import { HARMLESS_NOTES, NOTE_WORDS } from "./note-words";

// Why the report of a conversion does not allow it to take its Word template's place by itself, as codes, and what differs in plain words. None
// when it prints the same in every case that can happen and misses nothing.
export function versionProblems({ notes, words }: Pick<ConversionReport, "notes" | "words">): { codes: string[]; differs: string[] } {
  const telling = notes.filter((note) => note.part === "missing" || !HARMLESS_NOTES.has(note.code));
  const codes = [
    ...(telling.some((note) => note.part === "missing") ? ["MISSING_PARTS"] : []),
    ...(!words.ran ? ["WORDS_NOT_COMPARED"] : words.same ? [] : ["WORDS_DIFFER"]),
    ...(words.untested > 0 ? ["CONDITIONS_NOT_ALL_TRIED"] : []),
    ...(telling.some((note) => note.part === "changed") ? ["PRINTS_DIFFERENTLY"] : []),
  ];
  const times = (count: number) => (count > 1 ? " (" + count + " places)" : "");
  const codesOf = (code: string) => {
    const details = [...new Set(telling.flatMap((note) => (note.code === code && note.detail ? [note.detail] : [])))];
    return details.length > 0 ? " Format: " + details.join(" | ") : "";
  };
  const differs = [...new Set(telling.map((note) => note.code))].sort().map((code) => (NOTE_WORDS[code] ?? "Something else changed (" + code + ").") + codesOf(code) + times(telling.filter((note) => note.code === code).length));
  if (words.ran && !words.same) differs.unshift("The words differ in " + countNoun(words.differences.length, "place") + " when both are filled in with the same answers.");
  if (words.untested > 0) differs.push(countNoun(words.untested, "condition") + " could not be tried every way.");
  return { codes, differs };
}
