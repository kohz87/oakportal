import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";

// A section's settings in one line, in the editor's words: "Off by default · on when Nominee is Yes · numbered · starts a new page".
export function describeSection(attrs: SectionAttrs): string {
  return [
    describeSectionUse(attrs, ruleFieldLabel),
    attrs.numbered ? "numbered" : null,
    attrs.pageBreakBefore ? "starts a new page" : null,
    attrs.repeat ? "repeated for " + attrs.repeat : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}
