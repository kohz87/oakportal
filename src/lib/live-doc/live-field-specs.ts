import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { LiveState } from "./live-state-schema";

// The questions of a live document as the field boxes and the person and fee pickers take them. The words in a document are a person's own, so
// like a guessed type these never refuse a value ("waived" for a fee).
export function liveFieldSpecs(state: LiveState): FieldSpec[] {
  return state.fieldOrder.map((key) => {
    const { type, label, options, documentYear } = state.fields[key]!;
    return { key, label, type, choices: options.map((value) => ({ value, label: value })), source: "inferred", ...(documentYear ? { documentYear } : {}) };
  });
}
