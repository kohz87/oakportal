import { FIELD_PRESETS, type FieldPreset } from "./field-presets";
import type { FieldKind } from "./wizard-types";

// The preset for a field kind. Every kind has one, so the first preset is only a guard for bad input.
export function fieldPresetFor(kind: FieldKind): FieldPreset {
  return FIELD_PRESETS.find((preset) => preset.kind === kind) ?? FIELD_PRESETS[0];
}
