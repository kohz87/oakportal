import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { PartialMap } from "@/lib/templates/render-types";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { personQuestionsInDoc } from "./person-questions-in-doc";
import { repeatListTag } from "./repeat-list-tag";

export type DocPeople = { fields: Record<string, OakDocPersonField[]>; pickTags: string[]; labels: Record<string, string>; sectionsOf: Record<string, string[]> };

// What an Oakportal template asks about people: the list of each section that repeats for people, the questions about each person in it, and
// the sections that use it. A list of contacts goes by its section's name. Resolutions are typed, and an
// agreement's signers and representatives chosen on it, so they are not here.
export function docPeople(sections: readonly SectionNode[], partials: PartialMap, placeholders: unknown): DocPeople {
  const sectionsOf: Record<string, string[]> = {};
  const labels: Record<string, string> = {};
  for (const { attrs } of sections) {
    const tag = repeatListTag(attrs);
    if (tag === null || !partyRule(tag)) continue;
    (sectionsOf[tag] ??= []).push(attrs.id);
    if (attrs.repeat === "contacts") labels[tag] ??= sectionLabel(attrs.title);
  }
  return { fields: personQuestionsInDoc(sections, partials, placeholders), pickTags: Object.keys(sectionsOf), labels, sectionsOf };
}
