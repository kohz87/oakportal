import { isClearedSlot } from "@/server/forms/repeat/is-cleared-slot";
import type { PublicFormField } from "./public-form-view";

// The questions of the page Continue must hold the person on: each one the saved answers still get wrong, and each ID number inside an
// entry that was cleared for being wrong (it is asked again, never sent on without one). An entry's error is keyed "name#0": it counts
// against its question "name". Question keys only, each once.
export function pageProblemKeys(
  errors: Readonly<Record<string, string>>,
  fields: readonly PublicFormField[],
  answers: Readonly<Record<string, unknown>>,
  pageKeys: ReadonlySet<string>,
): string[] {
  const keys = new Set(Object.keys(errors).map((key) => key.split("#")[0]!).filter((key) => pageKeys.has(key)));
  for (const field of fields) {
    const held = answers[field.key];
    if (field.isIdNumber && pageKeys.has(field.key) && Array.isArray(held) && held.some(isClearedSlot)) keys.add(field.key);
  }
  return [...keys];
}
