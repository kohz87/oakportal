import type { NameCheckResultValue } from "./name-check-types";

// True when a result is for the name now typed: a result is hidden as soon as the name changes. Both sides are trimmed and runs of
// spaces made one, so a name with a double space (a pasted name) still shows its result.
export function isNameCheckCurrent(result: NameCheckResultValue, typed: string): boolean {
  const same = (text: string) => text.trim().replace(/\s+/g, " ");
  return same(result.name) === same(typed);
}
