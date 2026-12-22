import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repeatAliases } from "@/lib/templates/repeat-aliases";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import { listPieces } from "./list-pieces";
import { listSections } from "./list-sections";
import { REPEAT_ITEM_NAMES } from "./repeat-item-names";

// Where a sectioned template uses one field. sections: the sections whose text holds it. always: true when text outside the sections
// holds it too, so it is needed whatever is ticked. decides: the sections whose rule tests it. All keep the document's order.
export type FieldUse = { key: string; sections: string[]; always: boolean; decides: string[] };

// Every field of a sectioned template and where it is used. A field that only a rule tests is here too, so that it is asked. The rule of a
// required section is never read, so it asks nothing, and the fields of a repeated section's own list are filled from the list. Empty when the template has no sections.
export function fieldsBySection(doc: TiptapNode): FieldUse[] {
  if (listSections(doc).length === 0) return [];
  // Names of repeat items count across the whole template, as they do in one without sections.
  const aliases = repeatAliases(doc);
  const uses = new Map<string, FieldUse>();
  const entryOf = (key: string): FieldUse => {
    const use = uses.get(key) ?? { key, sections: [], always: false, decides: [] };
    uses.set(key, use);
    return use;
  };
  for (const { section, blocks } of listPieces(doc)) {
    const rule = section && section.attrs.use !== "required" ? section.attrs.rule : null;
    if (section && rule) entryOf(rule.field).decides.push(section.attrs.id);
    const listed = section?.attrs.repeat ? new Set([...aliases, ...REPEAT_ITEM_NAMES[section.attrs.repeat]]) : aliases;
    for (const { key } of templateFieldRefs({ type: "doc", content: [...blocks] }, listed)) {
      if (section) entryOf(key).sections.push(section.attrs.id);
      else entryOf(key).always = true;
    }
  }
  return [...uses.values()];
}
