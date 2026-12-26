import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { settleWordSection } from "@/lib/templates/word-section/settle-word-section";
import { prepareTemplateWrite, type PreparedTemplate } from "../prepare-template-write";
import { readConvertedWord } from "./read-converted-word";
import { wordSectionPlaceholders } from "./word-section-placeholders";

export type WordSection = Pick<PreparedTemplate, "contentJson" | "content"> & { placeholders: unknown[]; changes: string[] };

// A library section that is still a Word file from Oakcloud, as Oakportal would keep it, or in words why it cannot be brought over. unreadable: its file is missing, changed or no Word
// file, so that nothing of its wording is here. tryAgain: the disk did not give it just now. Nothing is stored.
export async function readWordSection(record: { contentJson: unknown; placeholders: unknown }, isScope: boolean): Promise<WordSection | { problem: string; unreadable?: true; tryAgain?: true }> {
  const converted = await readConvertedWord(record.contentJson);
  if ("problem" in converted) return converted.tryAgain ? converted : { problem: converted.problem, unreadable: true };
  const settled = settleWordSection(converted, isScope);
  if ("problem" in settled) return settled;
  const { contentJson, content } = prepareTemplateWrite(settled.doc);
  if (isBlankHtml(content)) return { problem: "Its Word file has no wording." };
  return { contentJson, content, placeholders: wordSectionPlaceholders(settled.doc, converted.fields, record.placeholders), changes: settled.changes };
}
