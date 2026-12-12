import { readStoredChoices } from "./read-stored-choices";

// The entries of a preset list as stored: plain texts, or the {label, value} objects an imported list holds.
export function readPresetOptions(raw: unknown): unknown[] {
  return readStoredChoices(raw).map((choice) => choice.stored);
}
