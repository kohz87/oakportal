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

/** What another signer has put in one box: a picture, or the words as they print. */
export type OtherMark = {
  key: string;
  documentId: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  signerName: string;
} & ({ kind: "signature" | "initials"; imageUrl: string } | { kind: "text"; text: string });

export interface PageSize {
  width: number;
  height: number; // PDF points
}

export interface FieldProblemNote {
  fieldId: string;
  message: string;
  /** Where the letters that can't be printed stand in this answer. */
  at?: number[];
}

export type SignatureKind = "signature" | "initials";

/** The signature and initials box ids across every document. */
export type PictureFieldIds = Record<SignatureKind, string[]>;

/** What the guide beside the current field shows: this signer's count across all documents, and where its bubble goes. */
export interface FieldGuide {
  done: number;
  total: number;
  noun: "signed" | "done";
  onNext(): void;
}

/** What the page says of others on the documents: they may still fill in boxes, or what they filled in could not be read. */
export type OthersNote = "filling" | "unread";
