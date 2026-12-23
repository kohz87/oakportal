import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionRuleText } from "@/lib/templates/sections/section-rule-text";

// Why one company's document has a section or not, in a line under its tick. labelOf gives a field's name on screen.
export function sectionReason(attrs: Pick<SectionAttrs, "repeat" | "rule">, decision: SectionDecision, labelOf: (key: string) => string): string {
  const rule = wholeRule(attrs);
  if (decision.by === "required") return "Required";
  if (decision.by === "person") return "Changed for this company";
  if (decision.by === "batch") return "Your tick for the batch";
  if (decision.hidden) return "Decided by a contact you can't see";
  if (decision.by === "rule" && rule) return "By rule: on when " + sectionRuleText(rule, labelOf);
  return decision.askField ? "Template default until " + labelOf(decision.askField) + " is known" : "Template default";
}
