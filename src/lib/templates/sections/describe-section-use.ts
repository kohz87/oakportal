import { repeatText } from "@/lib/templates/repeats/repeat-text";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { sectionRuleText } from "./section-rule-text";
import type { SectionAttrs, SectionUse } from "./oak-node-schemas";

const USES: Record<SectionUse, string> = { required: "Required", on: "On by default", off: "Off by default" };

// How a section is used, in a line: "Off by default · on when Nominee director is Yes · for each director". labelOf gives a field's name on screen.
export function describeSectionUse(attrs: SectionAttrs, labelOf: (key: string) => string): string {
  const rule = attrs.use === "required" ? null : wholeRule(attrs);
  return [USES[attrs.use], rule ? "on when " + sectionRuleText(rule, labelOf) : null, repeatText(attrs)].filter((part) => part !== null).join(" · ");
}
