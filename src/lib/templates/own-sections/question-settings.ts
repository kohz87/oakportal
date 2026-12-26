import { fieldLabel } from "@/lib/labels/field-label";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";

// What the resolutions a template started with knew about their questions, the way a template keeps it itself: the type and choices of each, and its name when the key says less. What was only
// guessed is left to be guessed again.
export function questionSettings(placeholders: readonly unknown[], keys: readonly string[]): unknown[] {
  return readFieldSpecs(placeholders, keys).flatMap(({ key, label, type, choices, source }) => {
    const named = label === fieldLabel(key) ? {} : { label };
    if (source === "inferred") return "label" in named ? [{ key, ...named }] : [];
    return [{ key, valueType: type, options: choices, ...named }];
  });
}
