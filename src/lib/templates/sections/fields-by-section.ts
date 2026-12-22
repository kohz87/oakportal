import { repeatAliases } from "@/lib/templates/repeat-aliases";
import type { PartialMap } from "@/lib/templates/render-types";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listPieces } from "./list-pieces";
import { listPrintedBlocks } from "./list-printed-blocks";
import { REPEAT_ITEM_NAMES } from "./repeat-item-names";

// Where a template uses one field. sections: the sections whose text holds it. always: true when text outside the sections
// holds it too, so it is needed whatever is ticked. decides: the sections whose rule tests it. All keep the document's order.
export type FieldUse = { key: string; sections: string[]; always: boolean; decides: string[] };

// Every field of a template and where it is used; without sections every field is needed always. A repeated section's own fields are filled from its
// list, so they are no questions. A field that only a rule tests is here
// too, so that it is asked. The rule of a required section is never read, so it asks nothing. With partials, the fields inside the
// standard clauses count where the clause stands; a stored template leaves them out, because a clause may change after it is saved.
export function fieldsBySection(doc: TiptapNode, partials: PartialMap = new Map()): FieldUse[] {
  // Names of the template's own repeat items count across the whole template; those of a clause only inside its repeat.
  const aliases = repeatAliases(doc);
  const uses = new Map<string, FieldUse>();
  const entryOf = (key: string): FieldUse => {
    const use = uses.get(key) ?? { key, sections: [], always: false, decides: [] };
    uses.set(key, use);
    return use;
  };
  for (const { section, blocks } of listPieces(doc)) {
    const rule = section && section.attrs.use !== "required" ? wholeRule(section.attrs) : null;
    if (section && rule) entryOf(rule.field).decides.push(section.attrs.id);
    const listed = section?.attrs.repeat ? new Set([...aliases, ...REPEAT_ITEM_NAMES[section.attrs.repeat]]) : aliases;
    const keys = new Set(listPrintedBlocks(blocks, partials, listed).flatMap((block) => templateFieldRefs(block.node, block.aliases).map((ref) => ref.key)));
    // The resolutions themselves are typed for the document, so a section that repeats for them asks for their text.
    if (section?.attrs.repeat === "resolutions") keys.add("resolution.items");
    for (const key of keys) {
      if (section) entryOf(key).sections.push(section.attrs.id);
      else entryOf(key).always = true;
    }
  }
  return [...uses.values()];
}
