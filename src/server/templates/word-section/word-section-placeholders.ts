import { isRecord } from "@/lib/db/is-record";
import { toInputJson } from "@/lib/db/to-input-json";
import { settingMatchesEntry } from "@/lib/templates/fields/setting-matches-entry";
import type { ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { convertedPlaceholders } from "@/lib/templates/oak-doc/to-tiptap/converted-placeholders";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { prepareTemplateWrite } from "../prepare-template-write";

// The questions of a converted Word file. The words of a question, and what it asks about each person of a list, are only in the list that came with the file (placeholders).
export function wordSectionPlaceholders(doc: TiptapNode, fields: ConvertedOakDoc["fields"], placeholders: unknown): unknown[] {
  const known: unknown[] = Array.isArray(placeholders) ? placeholders : [];
  const questions = convertedPlaceholders(prepareTemplateWrite(doc).placeholders, toInputJson(known), fields).map((entry) => {
    const { tag } = (isRecord(entry) && fields.find((field) => field.key === entry.key)) || {};
    const source = tag === undefined ? undefined : known.find((one) => settingMatchesEntry(one, tag));
    return isRecord(entry) && isRecord(source) && entry.valueType !== "person" && !entry.label ? { ...entry, label: source.label } : entry;
  });
  return [...questions, ...known.filter((one) => isRecord(one) && one.fieldKind === "personField")];
}
