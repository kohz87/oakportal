
import type { WizardField } from "./wizard-types";

// The fields as the service takes them: fractions of the page, one row per placed field.
export function fieldInputs(fields: readonly WizardField[]) {
  return fields.map((field) => ({
    key: field.key,
    documentId: field.documentId,
    page: field.page,
    signerId: field.signerId,
    kind: field.kind,
    x: field.rect.x,
    y: field.rect.y,
    width: field.rect.width,
    height: field.rect.height,
    required: field.required,
    label: field.label,
    chosen: field.chosen,
  }));
}
