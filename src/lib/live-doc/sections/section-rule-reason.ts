import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { HIDDEN_CONTACT_VALUE } from "../hidden-contact-value";
import type { LiveSection, LiveState } from "../live-state-schema";

const LONGEST = 40;

// Why a section is on or off when its rule decided it, in one short line: "By rule: Nominee director is Yes". Empty for one a person switched, one that always prints, and one that is
// as its template has it.
export function sectionRuleReason(attrs: Pick<SectionAttrs, "rule" | "repeat">, section: LiveSection, state: LiveState): string {
  const rule = wholeRule(attrs);
  if (!rule || (section.by !== "rule" && section.by !== "default")) return "";
  const field = Object.hasOwn(state.fields, rule.field) ? state.fields[rule.field]! : null;
  if (field?.value === HIDDEN_CONTACT_VALUE) return "Decided by a contact you can’t see";
  // Without an answer it is as its template has it.
  const letters = [...(field?.value.replace(/\s+/g, " ").trim() ?? "")];
  if (!field || section.by !== "rule" || letters.length === 0) return "";
  return "By rule: " + field.label + " is " + letters.slice(0, LONGEST).join("") + (letters.length > LONGEST ? "…" : "");
}
