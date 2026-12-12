// Where each page of one document has fields, in the colour of the signer, for the page thumbnails.
import type { FieldRect } from "./field-rect";
import { signerColour } from "./signer-colour";
import type { WizardField, WizardSigner } from "./wizard-types";

export interface PageMark {
  key: string;
  colour: string;
  rect: FieldRect;
}

export function pageMarks(fields: readonly WizardField[], signers: readonly WizardSigner[], documentId: string): Map<number, PageMark[]> {
  const marks = new Map<number, PageMark[]>();
  for (const field of fields) {
    if (field.documentId !== documentId) continue;
    const colour = signerColour(signers.findIndex((signer) => signer.id === field.signerId));
    marks.set(field.page, [...(marks.get(field.page) ?? []), { key: field.key, colour, rect: field.rect }]);
  }
  return marks;
}
