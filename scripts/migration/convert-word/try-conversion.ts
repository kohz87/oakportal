import { compareConvertedWords } from "../../../src/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import { convertOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { readWordTemplateFileState } from "../../../src/server/templates/read-word-template-file-state";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";
import { comparePrint } from "./compare-print";
import { conversionNoteCodes } from "./conversion-note-codes";
import type { ConvertEntry } from "./convert-report-types";
import { versionProblems } from "./version-problems";

// What converting this Word template would find, without making anything. With the margins Oakportal prints with, also how the two prints compare.
export async function tryConversion(contentJson: unknown, margins: PageMargins | null = null): Promise<Pick<ConvertEntry, "codes" | "notes" | "differs" | "print">> {
  const file = await readWordTemplateFileState(contentJson);
  if (file.state !== "ready") return { codes: [file.state === "missing" ? "WORD_FILE_MISSING" : "WORD_FILE_DOES_NOT_MATCH"], notes: [], differs: [] };
  let id = 0;
  const made = await convertOakDoc(file.bytes, () => "s" + ++id);
  const found = { ...versionProblems({ notes: made.notes, words: await compareConvertedWords(file.bytes, made) }), notes: conversionNoteCodes(made.notes) };
  return margins ? { ...found, print: await comparePrint(file.bytes, made, margins) } : found;
}
