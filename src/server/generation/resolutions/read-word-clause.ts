import { bundledFonts } from "@/lib/pdf-fonts/bundled-fonts";
import { isRecord } from "@/lib/db/is-record";
import { toInputJson } from "@/lib/db/to-input-json";
import { settingMatchesEntry } from "@/lib/templates/fields/setting-matches-entry";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { tidyLetter } from "@/lib/templates/letter/tidy-letter";
import { convertOakDoc, type ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { convertedPlaceholders } from "@/lib/templates/oak-doc/to-tiptap/converted-placeholders";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";

export type WordClause = { doc: TiptapNode; placeholders: unknown[] };

const MAX_KEPT = 300;
// By the checksum of the file, so that no file is turned into text twice. The oldest goes first.
const kept = new Map<string, ConvertedOakDoc>();

// A standard clause that is still a Word file from Oakcloud, as the text the converter of Word templates makes of it. Nothing is stored. In words, why it cannot be read.
export async function readWordClause(contentJson: unknown, placeholders: unknown): Promise<WordClause | string> {
  const sha = readOakDocMetadata(contentJson)?.sha256;
  let converted = sha ? kept.get(sha) : undefined;
  if (!converted) {
    const file = await readWordTemplateFileState(contentJson);
    if (file.state !== "ready") return file.state === "missing" ? "Its Word file has not been brought over from Oakcloud." : "Its Word file is not the one on record.";
    let count = 0;
    // The same ids at each reading, so the same clause is the same text.
    const read = await convertOakDoc(file.bytes, () => "clause" + ++count, bundledFonts()).catch(() => null);
    if (!read) return "Its Word file cannot be read.";
    if (read.notes.some((note) => note.part === "missing")) return "Its Word file holds something that would be left out. Rewrite it as an Oakportal partial.";
    converted = { ...read, doc: stampLetter(tidyLetter(read.doc), "now") };
    if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value!);
    if (sha) kept.set(sha, converted);
  }
  // The words of its questions, and what it asks about each person of a list, are only in the list that came with the file.
  const known: unknown[] = Array.isArray(placeholders) ? placeholders : [];
  const questions = convertedPlaceholders(prepareTemplateWrite(converted.doc).placeholders, toInputJson(known), converted.fields).map((entry) => {
    const { tag } = (isRecord(entry) && converted.fields.find((field) => field.key === entry.key)) || {};
    const source = tag === undefined ? undefined : known.find((one) => settingMatchesEntry(one, tag));
    return isRecord(entry) && isRecord(source) && entry.valueType !== "person" && !entry.label ? { ...entry, label: source.label } : entry;
  });
  return { doc: converted.doc, placeholders: [...questions, ...known.filter((one) => isRecord(one) && one.fieldKind === "personField")] };
}
