import type { RuleControl } from "./read-rule-answers";

// Whether a control counts: a radio or checkbox that is not ticked, and a disabled control (an entry or question a rule hides, or a
// control inside a disabled fieldset), give nothing.
export function isUsedControl(control: RuleControl): boolean {
  if ((control.type === "radio" || control.type === "checkbox") && control.checked === false) return false;
  return !(control.disabled === true || control.matches?.(":disabled") === true);
}
