// Plain data the signing page works with: the fields on each document, the signer's answers, and other people's marks.
// Types only; the server builds these in build-sign-documents and the client components read them.
export interface SignField {
  id: string;
  documentId: string;
  documentName: string;
  type: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number; // x, y, width and height are fractions 0..1 of the page
  name: string;
  required: boolean;
  value: string; // saved answer; today's date for DATE_SIGNED
}

export interface SignDocument {
  id: string;
  name: string;
  pageCount: number;
  fileUrl: string;
  fields: SignField[]; // in reading order
}

export interface SigningAnswers {
  fields: Record<string, string>;
  signature: string;
  initials: string;
}

export interface OtherMark {
  key: string;
  documentId: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "signature" | "initials";
  signerName: string;
  imageUrl: string;
}

export interface PageSize {
  width: number;
  height: number; // PDF points
}

export interface FieldProblemNote {
  fieldId: string;
  message: string;
}

export type SignatureKind = "signature" | "initials";

/** The signature and initials box ids across every document. */
export type PictureFieldIds = Record<SignatureKind, string[]>;

/** What the guide under the current field shows: this signer's count across all documents, and where its buttons go. */
export interface FieldGuide {
  done: number;
  total: number;
  noun: "signed" | "done";
  onNext(): void;
  onFinish(): void;
}
