import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { personFieldUses } from "./person-field-uses";
import { personRule } from "./person-rule";
import { repeatListTag } from "./repeat-list-tag";

// What these sections ask about each person of their lists ({{item.shares}} in the text, or in the rule per person), by the list's tag. The
// template's stored field list names and types a question where it can.
export function personQuestionsInDoc(sections: readonly SectionNode[], partials: PartialMap, placeholders: unknown): Record<string, OakDocPersonField[]> {
  const slots = sections.flatMap(({ attrs, content }) => {
    const tag = repeatListTag(attrs);
    const rule = personRule(attrs);
    if (tag === null) return [];
    return [...personFieldUses(attrs, content ?? [], partials), ...(rule ? [rule.field] : [])].flatMap((key) => (key.startsWith("item.") ? [{ section: tag, key: key.slice("item.".length) }] : []));
  });
  return personFieldsBySection(slots, readPersonFieldDefinitions(placeholders));
}
