import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { liveListName } from "./live-list-name";
import { livePersonRow } from "./live-person-row";
import { personCopyId } from "./person-copy-id";
import { tokensToFields } from "./tokens-to-fields";

// One person's own copy of a repeated section, from its pattern: a section of its own that no longer repeats, whose fields about the person are
// tied to them. Null when the pattern does not repeat, or its rule per person leaves this one out ("if this director is a company").
export function makePersonCopy(pattern: SectionNode, person: LivePerson): SectionNode | null {
  const { repeat } = pattern.attrs;
  const list = liveListName(pattern.attrs);
  if (repeat === null || list === null) return null;
  const rule = personRule(pattern.attrs);
  if (rule && !evaluateCondition({ field: rule.field, operator: rule.op, ...(rule.op === "truthy" ? {} : { value: rule.value }) }, livePersonRow(person, repeat).values)) return null;
  const names = REPEAT_ITEM_NAMES[repeat];
  return {
    ...pattern,
    attrs: { ...pattern.attrs, id: personCopyId(pattern.attrs.id, person.key), rule: null, repeat: null },
    content: tokensToFields(pattern.content ?? [], (key) => (names.includes(key.split(".")[0]!) ? { list, key: person.key } : null)),
  };
}
