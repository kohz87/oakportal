import { inferFieldType } from "@/lib/templates/fields/infer-field-type";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { PartialMap } from "@/lib/templates/render-types";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isYesNoRule } from "./is-yes-no-rule";
import { listPieces } from "./list-pieces";
import { listPrintedBlocks } from "./list-printed-blocks";
import { REPEAT_ITEM_NAMES } from "./repeat-item-names";

// Where a template uses one field. sections: the sections whose text holds it. always: true when text outside the sections
// holds it too, so it is needed whatever is ticked. decides: the sections whose rule tests it. All keep the document's order.
// yesNo: a question that is only there to decide sections, by rules that a Yes or a No answers. Never
// a key that names a date, a time, an amount or a number: that keeps its own box.
export type FieldUse = { key: string; sections: string[]; always: boolean; decides: string[]; yesNo?: true };

// Every field of a template and where it is used; without sections every field is needed always. A field that only a rule tests is here
// too, so that it is asked. The rule of a required section is never read, so it asks nothing. The name of a repeat's item
// ({{officer.name}}) is no field inside its repeat; outside, it prints blank unless it is answered, so it counts there. The names a
// repeated section's list fills are no questions either. With partials, the fields inside the standard clauses count where the clause stands; a stored template leaves them out, because a clause may change after it is saved.
export function fieldsBySection(doc: TiptapNode, partials: PartialMap = new Map()): FieldUse[] {
  const uses = new Map<string, FieldUse>();
  const otherRules = new Set<string>();
  const entryOf = (asked: string): FieldUse => {
    // Their subject line is typed with the resolutions.
    const key = asked === SUBJECT_LINE_KEY ? "resolution.items" : asked;
    const use = uses.get(key) ?? { key, sections: [], always: false, decides: [] };
    uses.set(key, use);
    return use;
  };
  for (const { section, blocks } of listPieces(doc)) {
    const rule = section && section.attrs.use !== "required" ? wholeRule(section.attrs) : null;
    if (section && rule) {
      entryOf(rule.field).decides.push(section.attrs.id);
      if (!isYesNoRule(rule)) otherRules.add(rule.field);
    }
    const listed = section?.attrs.repeat ? new Set(REPEAT_ITEM_NAMES[section.attrs.repeat]) : undefined;
    const keys = new Set(listPrintedBlocks(blocks, partials, listed).flatMap((block) => templateFieldRefs(block.node, block.aliases).map((ref) => ref.key)));
    // The resolutions themselves are typed for the document, so a section that repeats for them asks for their text.
    if (section?.attrs.repeat === "resolutions") keys.add("resolution.items");
    for (const key of keys) {
      if (section && !entryOf(key).sections.includes(section.attrs.id)) entryOf(key).sections.push(section.attrs.id);
      else if (section) continue;
      else entryOf(key).always = true;
    }
  }
  return [...uses.values()].map((use) => {
    const onlyDecides = use.decides.length > 0 && use.sections.length === 0 && !use.always;
    return onlyDecides && !otherRules.has(use.key) && !isCompanyDerivedKey(use.key) && inferFieldType(use.key, "") === "text" ? { ...use, yesNo: true } : use;
  });
}
