import { fieldLabel } from "@/lib/labels/field-label";
import { fieldExtras } from "@/lib/templates/fields/field-extras";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";

// What the resolutions a template started with knew about their questions, the way a template keeps it itself: the type and choices of each, and its name when the key says less. What was only
// guessed is left to be guessed again.
export function questionSettings(placeholders: readonly unknown[], keys: readonly string[]): unknown[] {
  return readFieldSpecs(placeholders, keys).flatMap((spec) => {
    const { key, label, type, choices, source } = spec;
    const { own: _own, ...extras } = fieldExtras(spec);
    void _own;
    const named = { ...(label === fieldLabel(key) ? {} : { label }), ...extras };
    if (source === "inferred") return Object.keys(named).length > 0 ? [{ key, ...named }] : [];
    return [{ key, valueType: type, options: choices, ...named }];
  });
}
