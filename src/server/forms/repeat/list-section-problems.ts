import { isRefusedInSection } from "./is-refused-in-section";
import { readRepeatSections } from "./read-repeat-sections";
import type { SectionField } from "./repeat-types";
import { labelOf } from "./label-of";

// The problems with the repeating sections of a form, in plain words: a start with no end, an end with no start, and a
// question inside a section that cannot be used there (an upload, a signature or a name check).
export function listSectionProblems(fields: readonly SectionField[]): { key: string; text: string }[] {
  const problems: { key: string; text: string }[] = [];
  const sections = readRepeatSections(fields);
  const closedEnds = new Set(sections.map((section) => section.end?.key).filter((key): key is string => key !== undefined));
  for (const section of sections) {
    const name = labelOf(section.start);
    if (section.end === null) problems.push({ key: section.start.key, text: "A repeating section has no end: " + name });
    for (const member of section.fields) {
      if (isRefusedInSection(member.type)) problems.push({ key: member.key, text: labelOf(member) + " cannot be used inside a repeating section." });
    }
  }
  for (const field of fields) {
    if (field.type === "PAGE_BREAK" && field.inputType === "repeat_end" && !closedEnds.has(field.key)) {
      problems.push({ key: field.key, text: "A repeating section end has no start: " + labelOf(field) });
    }
  }
  return problems;
}
