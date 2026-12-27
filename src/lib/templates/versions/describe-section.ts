import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";

// A section's settings in one line, in the editor's words: "Off at the start · on when Nominee is Yes · numbered · starts a new page". names: what the fields made in the text are called.
export function describeSection(attrs: SectionAttrs, names: ReadonlyMap<string, string> = new Map()): string {
  return [
    describeSectionUse(attrs, (key) => names.get(key) ?? ruleFieldLabel(key)),
    attrs.numbered ? (attrs.numberStop ? "numbered with a full stop" : "numbered") : null,
    attrs.pageBreakBefore ? "starts a new page" : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}
