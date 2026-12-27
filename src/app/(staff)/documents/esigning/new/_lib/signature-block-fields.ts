import type { FieldRect } from "./field-rect";
import { localId } from "./local-id";
import type { FieldKind, WizardField } from "./wizard-types";

/** A signature block of a document that has no signature box yet, or one whose signer has to be asked again (again). */
export interface WizardSignatureBlock {
  key: string;
  documentId: string;
  /** Who the document says signs there. */
  who: string;
  /** Whose record it is for ("contact:<id>", "officer:<id>"); null when the document names no one. */
  personKey: string | null;
  page: number;
  /** Its boxes are there, for a signer of that name who is somebody else on the company's record. */
  again?: true;
  /** The lines no box stands on; with again, those with one. */
  lines: { kind: FieldKind; label: string; page: number; rect: FieldRect }[];
}

// The fields a signature block gets once a person has said who signs it: one on each of its lines.
export function signatureBlockFields(block: WizardSignatureBlock, signerId: string): WizardField[] {
  return block.lines.map((line) => ({ key: localId(), documentId: block.documentId, page: line.page, signerId, kind: line.kind, rect: line.rect, required: true, label: line.label, chosen: true }));
}
