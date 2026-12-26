import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { tidyLetter } from "@/lib/templates/letter/tidy-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readConvertedWord } from "@/server/templates/word-section/read-converted-word";
import { wordSectionPlaceholders } from "@/server/templates/word-section/word-section-placeholders";

export type WordClause = { doc: TiptapNode; placeholders: unknown[] };

// A resolution of the library that is still a Word file from Oakcloud, as the text the converter of Word templates makes of it. Nothing is stored. In words, why it cannot be read.
export async function readWordClause(contentJson: unknown, placeholders: unknown): Promise<WordClause | string> {
  const converted = await readConvertedWord(contentJson);
  if ("problem" in converted) return converted.problem;
  if (converted.notes.some((note) => note.part === "missing")) return "Its Word file holds something that would be left out. Write it again as a section in Setup.";
  const doc = stampLetter(tidyLetter(converted.doc), "now");
  return { doc, placeholders: wordSectionPlaceholders(doc, converted.fields, placeholders) };
}
