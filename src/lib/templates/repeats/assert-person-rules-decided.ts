import { UndecidedConditionError } from "@/lib/templates/oak-doc/undecided-condition-error";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { personRule } from "./person-rule";
import type { RepeatRow } from "./repeat-row";

// Refuses, as filling a Word file does, a document in which a rule per person asks for a detail that is not known of one of them: it is absent from their values, which is something else than empty. Without this their text
// would be left out in silence. For a template whose empty details print nothing (hides-empty-details.ts); in every other one such a rule simply does not hold. Sections that are off count too: they can be
// switched on in the document, and nobody decides about their people again then. A question about each person is left aside: a section that is off has not asked it.
export function assertPersonRulesDecided(sections: readonly SectionAttrs[], rowsOf: (section: SectionAttrs) => readonly RepeatRow[]): void {
  const unknown = sections.flatMap((section) => {
    const field = personRule(section)?.field;
    return field && !field.startsWith("item.") && rowsOf(section).some((row) => !Object.hasOwn(row.values, field)) ? [field] : [];
  });
  if (unknown.length > 0) throw new UndecidedConditionError(unknown, "This template");
}
