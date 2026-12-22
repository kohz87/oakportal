import type { SectionRule } from "./oak-node-schemas";

// True when Yes or No answers what a rule asks: it looks for one of the two, or for anything but No.
export function isYesNoRule(rule: SectionRule): boolean {
  return rule.op === "truthy" || /^(yes|no)$/i.test(rule.value.trim());
}
