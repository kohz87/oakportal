import { sectionRuleText } from "./section-rule-text";
import type { SectionAttrs, SectionUse } from "./oak-node-schemas";

const USES: Record<SectionUse, string> = { required: "Required", on: "On by default", off: "Off by default" };

// How a section is used, in a line: "Off by default · on when Nominee director is Yes". labelOf gives a field's name on screen.
export function describeSectionUse({ use, rule }: SectionAttrs, labelOf: (key: string) => string): string {
  return use === "required" || !rule ? USES[use] : USES[use] + " · on when " + sectionRuleText(rule, labelOf);
}
