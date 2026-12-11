import type { FieldChoice } from "./field-choice";
import { MAPPING_TARGET_KEYS, type MappingTarget } from "./mapping-targets";
import { readStoredChoices } from "./read-stored-choices";

// The Json "options" column of a FormField: Oakportal's own {choices, mapTo, presetId}, or the bare list an import leaves.
export interface FieldOptions {
  /** The stored values, exactly as stored. */
  choices: string[];
  /** The same choices in the same order, with their wording, flags and stored entry. */
  entries: FieldChoice[];
  mapTo: MappingTarget | null;
  presetId: string | null;
}

// Lenient read, and the one reader of stored choices: anything unexpected reads as "no choices, no mapping".
export function readFieldOptions(raw: unknown): FieldOptions {
  const entries = readStoredChoices(raw);
  const choices = entries.map((entry) => entry.value);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { choices, entries, mapTo: null, presetId: null };
  const value = raw as Record<string, unknown>;
  const mapTo =
    typeof value.mapTo === "string" && (MAPPING_TARGET_KEYS as readonly string[]).includes(value.mapTo)
      ? (value.mapTo as MappingTarget)
      : null;
  const presetId = typeof value.presetId === "string" ? value.presetId : null;
  return { choices, entries, mapTo, presetId };
}
