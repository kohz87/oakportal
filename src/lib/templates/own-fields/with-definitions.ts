import { isRecord } from "@/lib/db/is-record";
import { settingMatchesEntry } from "@/lib/templates/fields/setting-matches-entry";
import type { PartialMap } from "@/lib/templates/render-types";
import { personFieldUses } from "@/lib/templates/repeats/person-field-uses";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { FieldDefinition } from "./field-definition-schema";
import { fieldDefinitions } from "./field-definitions";
import { readDefinitions } from "./read-definitions";

const ITEM = "item.";
const SAID = ["own", "label", "valueType", "options", "help", "usual", "optional"];

// The question list of a template with the fields made in its text and in the library's sections in it written in, for whoever asks, checks or prints them. What the text says itself wins over the list; for a
// field of the library the type the template was given (Field types) does. own marks what was written in here, so that a save never keeps it when the text says it no more. A field asked for each person goes in once for each list whose section names it.
export function withDefinitions(placeholders: unknown, doc: TiptapNode, partials: PartialMap): unknown[] {
  const entries: unknown[] = Array.isArray(placeholders) ? [...placeholders] : [];
  const own = new Set(readDefinitions(doc).map(({ key }) => key));
  const said = ({ label, type, options, help, usual, optional }: FieldDefinition) => ({ own: true, label, valueType: type, ...(options ? { options } : {}), ...(help ? { help } : {}), ...(usual ? { usual } : {}), ...(optional ? { optional } : {}) });
  for (const field of fieldDefinitions(doc, partials).values()) {
    if (field.key.startsWith(ITEM)) continue;
    const index = entries.findIndex((entry) => settingMatchesEntry(entry, field.key));
    const found = entries[index];
    if (isRecord(found) && !own.has(field.key) && found.valueType != null) continue;
    const rest = isRecord(found) ? Object.fromEntries(Object.entries(found).filter(([name]) => !SAID.includes(name))) : { type: "field", key: field.key };
    if (index < 0) entries.push({ ...rest, ...said(field) });
    else entries[index] = { ...rest, ...said(field) };
  }
  const about = [...fieldDefinitions(doc, partials).values()].filter(({ key }) => key.startsWith(ITEM));
  const lists = about.length === 0 ? [] : listSections(doc).flatMap(({ attrs, content }) => personFieldUses(attrs, content ?? [], partials).map((key) => ({ key, tag: repeatListTag(attrs) })));
  for (const field of about) {
    for (const repeaterTag of new Set(lists.filter(({ key }) => key === field.key).map(({ tag }) => tag))) {
      const at = entries.findIndex((entry) => isRecord(entry) && entry.fieldKind === "personField" && entry.key === field.key && entry.repeaterTag === repeaterTag);
      const entry = { fieldKind: "personField", key: field.key, repeaterTag, type: field.type, ...said(field) };
      if (at < 0) entries.push(entry);
      else if (own.has(field.key)) entries[at] = entry;
    }
  }
  return entries;
}
