import { bundledFonts } from "../../../src/lib/pdf-fonts/bundled-fonts";
import { compareConvertedWords } from "../../../src/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import { convertOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { readWordTemplateFileState } from "../../../src/server/templates/read-word-template-file-state";
import { comparePrint } from "./compare-print";
import { conversionNoteCodes } from "./conversion-note-codes";
import type { ConvertEntry } from "./convert-report-types";
import { printProblems } from "./print-problems";
import { versionProblems } from "./version-problems";

// What converting this Word template would find, without making anything. With prints, also how the two prints compare.
export async function tryConversion(contentJson: unknown, prints = false): Promise<Pick<ConvertEntry, "codes" | "notes" | "differs" | "print">> {
  const file = await readWordTemplateFileState(contentJson);
  if (file.state !== "ready") return { codes: [file.state === "missing" ? "WORD_FILE_MISSING" : "WORD_FILE_DOES_NOT_MATCH"], notes: [], differs: [] };
  let id = 0;
  const made = await convertOakDoc(file.bytes, () => "s" + ++id, bundledFonts());
  const found = { ...versionProblems({ notes: made.notes, words: await compareConvertedWords(file.bytes, made) }), notes: conversionNoteCodes(made.notes) };
  if (!prints) return found;
  const print = await comparePrint(file.bytes, made);
  return { ...found, codes: [...found.codes, ...printProblems(print)], print };
}
