// The values of a repeating section's total question as the browser sees them: enabled controls named answer:<key>#<n>, by entry.
// A disabled control (an entry a rule hides) is not counted, so it is left out.
export interface TotalControl {
  name: string;
  value: string;
  disabled: boolean;
}

export function repeatTotalValues(controls: readonly TotalControl[], fieldKey: string): (string | null)[] {
  const prefix = "answer:" + fieldKey + "#";
  const values: (string | null)[] = [];
  for (const control of controls) {
    if (!control.name.startsWith(prefix) || control.disabled) continue;
    const entry = parseInt(control.name.slice(prefix.length), 10);
    if (Number.isFinite(entry)) values[entry] = control.value;
  }
  return Array.from(values, (value) => value ?? null);
}
