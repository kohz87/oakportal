import type { WizardField } from "./wizard-types";

// Puts a deleted field back where it was in the list (the Undo after Delete). A field already there is left alone.
export function restoreField(fields: readonly WizardField[], field: WizardField, index: number): WizardField[] {
  if (fields.some((item) => item.key === field.key)) return [...fields];
  const next = [...fields];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, field);
  return next;
}
