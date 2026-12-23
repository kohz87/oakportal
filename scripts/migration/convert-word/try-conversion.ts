import { compareConvertedWords } from "../../../src/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import { convertOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { readWordTemplateFileState } from "../../../src/server/templates/read-word-template-file-state";
import { conversionNoteCodes } from "./conversion-note-codes";
import type { ConvertEntry } from "./convert-report-types";
import { versionProblems } from "./version-problems";

// What converting this Word template would find, without making anything.
export async function tryConversion(contentJson: unknown): Promise<Pick<ConvertEntry, "codes" | "notes" | "differs">> {
  const file = await readWordTemplateFileState(contentJson);
  if (file.state !== "ready") return { codes: [file.state === "missing" ? "WORD_FILE_MISSING" : "WORD_FILE_DOES_NOT_MATCH"], notes: [], differs: [] };
  let id = 0;
  const made = await convertOakDoc(file.bytes, () => "s" + ++id);
  return { ...versionProblems({ notes: made.notes, words: await compareConvertedWords(file.bytes, made) }), notes: conversionNoteCodes(made.notes) };
}
