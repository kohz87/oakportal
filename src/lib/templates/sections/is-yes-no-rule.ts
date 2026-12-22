import { YES_NO_CHOICES } from "@/lib/templates/fields/yes-no-choices";
import type { SectionRule } from "./oak-node-schemas";

// True when Yes or No answers what a rule asks: it looks for one of the two, spelled just as they print (rules compare exactly, so no
// answer of a yes or no question ever meets "yes"), or for anything but No.
export function isYesNoRule(rule: SectionRule): boolean {
  return rule.op === "truthy" || YES_NO_CHOICES.some(({ value }) => value === rule.value);
}
