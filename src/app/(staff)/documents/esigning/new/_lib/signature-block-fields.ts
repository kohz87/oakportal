import type { FieldRect } from "./field-rect";
import { localId } from "./local-id";
import type { FieldKind, WizardField } from "./wizard-types";

/** A signature block of a document that no signer of the envelope matches. */
export interface WizardSignatureBlock {
  key: string;
  documentId: string;
  /** Who the document says signs there. */
  who: string;
  page: number;
  lines: { kind: FieldKind; label: string; page: number; rect: FieldRect }[];
}

// The fields a signature block gets once a person has said who signs it: one on each of its lines.
export function signatureBlockFields(block: WizardSignatureBlock, signerId: string): WizardField[] {
  return block.lines.map((line) => ({ key: localId(), documentId: block.documentId, page: line.page, signerId, kind: line.kind, rect: line.rect, required: true, label: line.label }));
}
