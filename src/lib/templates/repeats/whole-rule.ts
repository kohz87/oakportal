import type { SectionAttrs, SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { personRule } from "./person-rule";

// The rule that says whether the whole section is used, or null. A rule per person (person-rule.ts) is not one.
export function wholeRule(attrs: Pick<SectionAttrs, "repeat" | "rule">): SectionRule | null {
  return personRule(attrs) ? null : attrs.rule;
}
