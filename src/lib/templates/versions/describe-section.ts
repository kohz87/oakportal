import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { fieldLabel } from "@/lib/labels/field-label";

const USES = { required: "Required", on: "On to begin with", off: "Off to begin with" } as const;

// A section's settings in one line: "Off to begin with, on when Nominee is “Yes”, numbered, starts a new page".
export function describeSection(attrs: SectionAttrs): string {
  const { rule } = attrs;
  const field = rule ? fieldLabel(rule.field) : "";
  const when = !rule ? null : rule.op === "truthy" ? "on when " + field + " has a value" : "on when " + field + (rule.op === "equals" ? " is “" : " is not “") + rule.value + "”";
  return [
    USES[attrs.use],
    when,
    attrs.numbered ? "numbered" : null,
    attrs.pageBreakBefore ? "starts a new page" : null,
    attrs.repeat ? "repeated for " + attrs.repeat : null,
  ]
    .filter((part) => part !== null)
    .join(", ");
}
