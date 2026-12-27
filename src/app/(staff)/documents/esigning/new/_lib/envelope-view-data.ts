import type { CopyVisibility, GroupLetter } from "./wizard-types";

// The envelope as the wizard reads it. Built from getEnvelope by _data/load-envelope-view.ts.
export interface EnvelopeViewDocument {
  id: string;
  fileName: string;
  pageCount: number;
  hash: string;
  sourceKind: string;
  sourceId: string | null;
  visibility: CopyVisibility;
  companyId: string | null;
  toRead?: boolean;
}

export interface EnvelopeViewRecipient {
  id: string;
  name: string;
  email: string;
  role: string;
  address: string;
  contactId: string | null;
  officerId: string | null;
  type: "SIGNER" | "CC";
  signingGroup: GroupLetter | null;
  signingOrder: number | null;
  requiresAccessCode: boolean;
}

export interface EnvelopeViewField {
  id: string;
  envelopeDocumentId: string;
  recipientId: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: string;
  required: boolean;
  label: string | null;
}

export interface EnvelopeViewDelivery {
  deliveryMethod: "SHARE_LINK" | "EMAIL";
  emailSubject: string | null;
  emailMessage: string | null;
  expiryDays: number | null;
  expiresAt: Date | null;
  remindBeforeDays: number | null;
  remindersEnabled: boolean;
  reminderEveryDays: number | null;
  reminderMaxCount: number | null;
  notifySignersOnCompletion: boolean;
  copyCcOnCompletion: boolean;
  saveToSharePoint: boolean;
}

export interface EnvelopeViewData {
  id: string;
  title: string;
  status: string;
  companyId: string | null;
  companyName: string | null;
  signingOrder: "PARALLEL" | "SEQUENTIAL" | "MIXED";
  documents: EnvelopeViewDocument[];
  recipients: EnvelopeViewRecipient[];
  fields: EnvelopeViewField[];
  delivery: EnvelopeViewDelivery;
  /** Signers who are two people now (listPartedSigners). */
  partedSigners?: string[];
}
