import { isUsedControl } from "./is-used-control";
import type { RuleControl } from "./read-rule-answers";

// The posted values of one source question, by entry (answer:<key>#<n>), or the single legacy control (answer:<key>).
export function readEntriesOf(controls: readonly RuleControl[], key: string): string[] {
  const prefix = "answer:" + key + "#";
  const entries: string[] = [];
  for (const control of controls) {
    if (!isUsedControl(control)) continue;
    if (control.name === "answer:" + key) return [control.value.trim()];
    if (!control.name.startsWith(prefix)) continue;
    const entry = parseInt(control.name.slice(prefix.length), 10);
    if (Number.isFinite(entry)) entries[entry] = control.value.trim();
  }
  return Array.from(entries, (value) => value ?? "");
}
