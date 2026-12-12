import { clampRect } from "./clamp-rect";
import { fieldPresetFor } from "./field-preset-for";
import type { FieldKind, WizardField } from "./wizard-types";

// What changes when a placed field gets another type: the type's size, required again, and a name that only said the old
// type goes with it. A name the sender wrote stays.
export function changeFieldKind(field: WizardField, kind: FieldKind): Pick<WizardField, "kind" | "rect" | "required" | "label"> {
  const preset = fieldPresetFor(kind);
  const rect = clampRect({ ...field.rect, width: preset.width, height: preset.height }, preset.width, preset.height);
  const label = field.label === fieldPresetFor(field.kind).label ? "" : field.label;
  return { kind, rect, required: true, label };
}
