// Shapes the New envelope wizard keeps in client state. Each step saves to the server through an action.
import type { FieldRect } from "./field-rect";

export type SigningOrderChoice = "Parallel" | "Sequential" | "Groups";
export type GroupLetter = "A" | "B" | "C" | "D";
export type FieldKind = "SIGNATURE" | "INITIALS" | "DATE_SIGNED" | "NAME" | "TEXT" | "CHECKBOX";
export type DeliveryChoice = "link" | "email";
export type AccessChoice = "link" | "code";
export type CopyVisibility = "EVERYONE" | "SIGNERS_ONLY";
export type WizardStepNumber = 1 | 2 | 3 | 4 | 5;

export interface WizardDocument {
  envelopeDocumentId: string;
  name: string;
  pageCount: number;
  /** The fingerprint of the PDF this page shows, sent back with a save and the send. */
  hash: string;
  sourceLabel: string;
  // The vault or generated document it came from, when known.
  sourceId: string | null;
  visibility: CopyVisibility;
  /** The company of the vault or generated document; null for uploads, SharePoint copies and documents with none. */
  companyId: string | null;
  /** It goes along to be read, so it needs no signature. */
  toRead?: boolean;
}

export interface WizardSigner {
  // The recipient id once saved. Before the first save it starts with "new-".
  id: string;
  name: string;
  role: string;
  email: string;
  address: string;
  contactId: string | null;
  officerId: string | null;
  group: GroupLetter;
}

export interface WizardCopyRecipient {
  id: string;
  name: string;
  email: string;
}

export interface WizardField {
  key: string;
  documentId: string;
  page: number;
  signerId: string;
  kind: FieldKind;
  rect: FieldRect;
  // A checkbox must be ticked, or a text answer filled in, before the signer can sign.
  required: boolean;
  // The name the sender gave the field; empty means the name of its type.
  label: string;
  /** A person chose this signer for it on this page. */
  chosen?: true;
}

export interface WizardDelivery {
  method: DeliveryChoice;
  subject: string;
  message: string;
  access: AccessChoice;
  // Days counted from the moment of sending. 0 means the links never expire; -1 keeps the fixed date of an older draft.
  expiryDays: number;
  // That fixed date (ISO), when the draft has one.
  fixedExpiresAt?: string | null;
  remindersOn: boolean;
  everyDays: number;
  maxReminders: number;
  // One reminder this many days before the links expire; null is off. It needs an expiry, not the regular reminders.
  remindBeforeDays: number | null;
  notifySignersOnCompletion: boolean;
  copyCcOnCompletion: boolean;
  saveToSharePoint: boolean;
}

export interface WizardState {
  envelopeId: string | null;
  title: string;
  companyId: string | null;
  companyName: string | null;
  step: WizardStepNumber;
  documents: WizardDocument[];
  signers: WizardSigner[];
  copyTo: WizardCopyRecipient[];
  order: SigningOrderChoice;
  fields: WizardField[];
  delivery: WizardDelivery;
  documentIndex: number;
  page: number;
  // The field the next click places; null when nothing is armed.
  tool: FieldKind | null;
  activeSignerId: string | null;
  selectedFieldKey: string | null;
  /** It was made ready elsewhere without a box: its fields are placed once, when the person goes on from step 2 with signers. */
  placesWaiting?: boolean;
  /** Some fields stand where they were guessed when it was made ready elsewhere. */
  placesSuggested?: boolean;
  /** Signers who were one person when the envelope was made and are two now, and the signers as they were read (PartedSigners). */
  partedSigners?: { names: string[]; before: string };
}
