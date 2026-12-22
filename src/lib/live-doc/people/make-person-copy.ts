import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { OAK_FIELD, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { entryField } from "./entry-field";
import { liveListName } from "./live-list-name";
import { livePersonRow } from "./live-person-row";
import { personCopyId } from "./person-copy-id";

// One person's own copy of a repeated section, from its pattern: a section of its own that no longer repeats, whose fields about the person are
// tied to them. Null when the pattern does not repeat, or its rule per person leaves this one out ("if this director is a company").
export function makePersonCopy(pattern: SectionNode, person: LivePerson): SectionNode | null {
  const { repeat } = pattern.attrs;
  const list = liveListName(pattern.attrs);
  if (repeat === null || list === null) return null;
  const rule = personRule(pattern.attrs);
  if (rule && !evaluateCondition({ field: rule.field, operator: rule.op, ...(rule.op === "truthy" ? {} : { value: rule.value }) }, livePersonRow(person, list).values)) return null;
  const tie = (node: TiptapNode): TiptapNode => {
    if (node.type !== OAK_FIELD) return node.content ? { ...node, content: node.content.map(tie) } : node;
    const attrs = node.attrs as FieldAttrs;
    return { ...node, attrs: attrs.person ? attrs : (entryField(attrs.key, repeat, { list, key: person.key }) ?? attrs) };
  };
  return {
    ...pattern,
    attrs: { ...pattern.attrs, id: personCopyId(pattern.attrs.id, person.key), rule: null, repeat: null },
    content: (pattern.content ?? []).map(tie),
  };
}
