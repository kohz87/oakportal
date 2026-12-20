import type { TotalControl } from "./repeat-total-values";

interface ControlLike {
  name: string;
  value: string;
  disabled: boolean;
  matches(selector: string): boolean;
}

// The form's controls as the total reads them. A control inside a disabled fieldset (an entry a rule hides) answers ":disabled"
// even though its own disabled flag is false, so that is what counts.
export function readTotalControls(controls: readonly ControlLike[]): TotalControl[] {
  return controls.map((control) => ({ name: control.name, value: control.value, disabled: control.disabled || control.matches(":disabled") }));
}
