import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { BatchTemplate } from "../sections/load-batch-templates";
import type { WordRecord } from "../sources/load-record-reader";

// The questions of a Word template as a page of its own: one line for each value it asks for or prints from the company, so that the same boxes, blanks and
// order serve a template whose text cannot be shown here. values: the company fields as the Word file prints them; one it cannot print is
// blank. This page is never made into a document.
export function wordQuestionsTemplate(template: BatchTemplate, printed: readonly string[], word: WordRecord): { template: BatchTemplate; values: Record<string, string> } {
  const record = [...new Set(printed)].filter((key) => PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key));
  const keys = [...new Set([...template.uses.map((use) => use.key).filter((key) => !key.startsWith("company.")), ...record])];
  return {
    template: { ...template, sections: [], content: "", contentJson: { type: "doc", content: keys.map((key) => ({ type: "paragraph", content: [{ type: "text", text: "{{" + key + "}}" }] })) } },
    values: Object.fromEntries(record.map((key) => [key, word.values[key] ?? ""])),
  };
}
