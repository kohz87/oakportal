// Reads the Json "options" column of a FormField for the server: the choices (through the lib reader), the record mapping
// and the preset. Lenient: anything unexpected reads as no choices and no mapping.
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { MAPPING_TARGET_KEYS, type MappingTarget } from "@/server/forms/mapping-targets";

export interface OptionsColumn {
  /** The stored values, exactly as stored. */
  choices: string[];
  /** The same choices in the same order, with their wording, flags and stored entry. */
  entries: FieldChoice[];
  mapTo: MappingTarget | null;
  presetId: string | null;
}

export function readOptionsColumn(raw: unknown): OptionsColumn {
  const entries = readFieldOptions(raw);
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
