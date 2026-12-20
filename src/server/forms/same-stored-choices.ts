import { readFieldOptions } from "@/lib/forms/options/read-field-option";

// Whether two stored option lists mean the same thing, read through the typed reader (the stored entry itself is left out). A
// choice written as a plain text and as { value, label } with the same wording is the same choice, so a save that changes
// nothing writes nothing.
export function sameStoredChoices(a: unknown, b: unknown): boolean {
  const meaning = (raw: unknown) => JSON.stringify(readFieldOptions(raw).map((choice) => ({ ...choice, stored: null })));
  return meaning(a) === meaning(b);
}
