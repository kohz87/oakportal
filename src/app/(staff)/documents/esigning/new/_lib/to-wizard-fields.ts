import type { EnvelopeViewField } from "./envelope-view-data";
import { fieldKindOf } from "./field-kind-of";
import type { WizardField } from "./wizard-types";

// Fields as the page canvas edits them: fractions of the page, keyed by document and signer.
export function toWizardFields(fields: readonly EnvelopeViewField[]): WizardField[] {
  return fields.map((field) => ({
    key: field.id,
    documentId: field.envelopeDocumentId,
    page: field.page,
    signerId: field.recipientId,
    kind: fieldKindOf(field.type),
    rect: { x: field.x, y: field.y, width: field.width, height: field.height },
    required: field.required,
    label: field.label ?? "",
  }));
}
