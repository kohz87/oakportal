import type { LiveSection, LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// Why this document has a section or not, in a line under its tick.
export function liveSectionReason({ rule }: Pick<SectionAttrs, "rule">, section: LiveSection, state: LiveState): string {
  if (section.by === "required") return "Required";
  if (section.by === "person") return "Your tick";
  if (section.by === "batch") return "Ticked for the batch";
  const field = rule && Object.hasOwn(state.fields, rule.field) ? state.fields[rule.field]! : null;
  if (section.by === "rule" && field) return "By rule: " + field.label + " is " + field.value;
  return field ? "Template default until " + field.label + " is known" : "Template default";
}
