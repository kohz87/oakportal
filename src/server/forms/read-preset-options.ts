import { readFieldOptions } from "@/lib/forms/options/read-field-option";

// The entries of a preset list as stored: plain texts, or the {label, value} objects an imported list holds.
export function readPresetOptions(raw: unknown): unknown[] {
  return readFieldOptions(raw).map((choice) => choice.stored);
}
