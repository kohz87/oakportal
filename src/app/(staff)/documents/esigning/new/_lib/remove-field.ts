import type { WizardField } from "./wizard-types";

export function removeField(fields: readonly WizardField[], key: string): WizardField[] {
  return fields.filter((field) => field.key !== key);
}
