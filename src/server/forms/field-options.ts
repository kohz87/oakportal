import { MAPPING_TARGET_KEYS, type MappingTarget } from "./mapping-targets";

// The Json "options" column of a FormField. choices are plain strings so the public renderer can read them directly.
export interface FieldOptions {
  choices: string[];
  mapTo: MappingTarget | null;
  presetId: string | null;
}

// Lenient read: anything that is not the expected shape reads as "no choices, no mapping".
export function readFieldOptions(raw: unknown): FieldOptions {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { choices: [], mapTo: null, presetId: null };
  const value = raw as Record<string, unknown>;
  const choices = Array.isArray(value.choices)
    ? value.choices.filter((choice): choice is string => typeof choice === "string")
    : [];
  const mapTo =
    typeof value.mapTo === "string" && (MAPPING_TARGET_KEYS as readonly string[]).includes(value.mapTo)
      ? (value.mapTo as MappingTarget)
      : null;
  const presetId = typeof value.presetId === "string" ? value.presetId : null;
  return { choices, mapTo, presetId };
}
