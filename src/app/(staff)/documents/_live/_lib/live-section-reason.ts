import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import type { LiveSection, LiveState } from "@/lib/live-doc/live-state-schema";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// Why this document has a section or not, in a line under its tick.
export function liveSectionReason(attrs: Pick<SectionAttrs, "rule" | "repeat">, section: LiveSection, state: LiveState): string {
  const rule = wholeRule(attrs);
  if (section.by === "required") return "Required";
  if (section.by === "person") return "Your tick";
  if (section.by === "batch") return "Ticked for the batch";
  const field = rule && Object.hasOwn(state.fields, rule.field) ? state.fields[rule.field]! : null;
  if (field?.value === HIDDEN_CONTACT_VALUE) return "Decided by a contact you can’t see";
  if (section.by === "rule" && field) return "By rule: " + field.label + " is " + field.value;
  return field ? "Template default until " + field.label + " is known" : "Template default";
}
