import type { WizardField } from "./wizard-types";

// Returns the fields with one changed. Used while a field is dragged or resized, and for signer or type changes.
export function replaceField(fields: readonly WizardField[], key: string, change: Partial<WizardField>): WizardField[] {
  return fields.map((field) => (field.key === key ? { ...field, ...change } : field));
}
