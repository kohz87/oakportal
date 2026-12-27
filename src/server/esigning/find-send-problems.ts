import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { findEmailProblems } from "./find-email-problems";

// The problem of a document that is no longer the one that was added.
export const DOCUMENT_CHANGED = "DOCUMENT_CHANGED";

// The problem of a draft whose company is in the recycle bin, and what is said about it.
export const COMPANY_DELETED = "COMPANY_DELETED";
export const COMPANY_DELETED_MESSAGE = "The company of this envelope has been deleted. Restore the company, or choose another one, before sending.";

// The problem of a signer from before who stands on the block of somebody else of their name.
export const SIGNER_UNSURE = "SIGNER_UNSURE";

export interface SendProblem {
  code: string;
  message: string;
  recipientId?: string;
  envelopeDocumentId?: string;
}

export interface SendSnapshot {
  status: string;
  signingOrder: string;
  deliveryMethod: string;
  // The draft's expiry: a number of days counted from sending, or else a fixed date.
  expiryDays?: number | null;
  expiresAt?: Date | null;
  // The printed title and company name: read by the warnings before sending, not by the blocking rules.
  title?: string;
  companyName?: string | null;
  companyDeleted?: boolean;
  // Email is not set up here.
  mailOff?: boolean;
  // problem: why a document cannot be sent as it stands (checkGeneratedSources), when it was changed since it was added.
  // toRead: it goes along to be read, so it needs no signature.
  documents: { id: string; fileName: string; problem?: string | null; toRead?: boolean | null }[];
  recipients: {
    id: string;
    name: string;
    type: string;
    email: string | null;
    role?: string | null;
    requiresAccessCode?: boolean;
    signingOrder: number | null;
    signingGroup: string | null;
  }[];
  fields: { recipientId: string; documentId: string; type: string }[];
  // Who signs for whom has to be asked again (findUnsureSigners).
  unsure?: { recipientId: string; envelopeDocumentId: string; message: string }[];
}

// The rules a draft must pass before it can be sent. Pure, so it is tested without a database.
export function findSendProblems(snapshot: SendSnapshot, now: Date = new Date()): SendProblem[] {
  const problems: SendProblem[] = [];
  if (snapshot.status !== "DRAFT") {
    problems.push({ code: "NOT_DRAFT", message: "Only a draft can be sent." });
  }
  for (const one of snapshot.unsure ?? []) problems.push({ code: SIGNER_UNSURE, ...one });
  if (snapshot.companyDeleted) problems.push({ code: COMPANY_DELETED, message: COMPANY_DELETED_MESSAGE });
  if (!snapshot.expiryDays && snapshot.expiresAt && snapshot.expiresAt.getTime() <= now.getTime()) {
    problems.push({
      code: "EXPIRY_PASSED",
      message: "The expiry date of this draft, " + formatDateTimeSgt(snapshot.expiresAt) + ", has passed. Choose a new expiry in the wizard before sending.",
    });
  }
  if (snapshot.documents.length === 0) {
    problems.push({ code: "NO_DOCUMENTS", message: "Add at least one document." });
  }
  for (const document of snapshot.documents) {
    if (document.problem) problems.push({ code: DOCUMENT_CHANGED, message: document.problem, envelopeDocumentId: document.id });
  }
  const signers = snapshot.recipients.filter((recipient) => recipient.type === "SIGNER");
  if (signers.length === 0) {
    problems.push({ code: "NO_SIGNERS", message: "Add at least one signer." });
  }
  if (snapshot.mailOff) problems.push(...findEmailProblems({ deliveryMethod: "SHARE_LINK", mailOff: true, signers }));
  // Who signs what follows from the fields: a document needs one signature from a signer (unless it goes along to be read), a signer needs one somewhere.
  const signerIds = new Set(signers.map((signer) => signer.id));
  const signatures = snapshot.fields.filter((field) => field.type === "SIGNATURE" && signerIds.has(field.recipientId));
  for (const document of snapshot.documents) {
    if (!document.toRead && !signatures.some((field) => field.documentId === document.id)) {
      problems.push({
        code: "DOCUMENT_WITHOUT_SIGNER",
        message: document.fileName + " needs a signature field.",
        envelopeDocumentId: document.id,
      });
    }
  }
  for (const signer of signers) {
    if (!snapshot.mailOff) problems.push(...findEmailProblems({ deliveryMethod: snapshot.deliveryMethod === "EMAIL" ? "EMAIL" : "SHARE_LINK", signers: [signer] }));
    if (snapshot.signingOrder === "SEQUENTIAL" && signer.signingOrder === null) {
      problems.push({ code: "SIGNING_ORDER_MISSING", message: signer.name + " has no signing step.", recipientId: signer.id });
    }
    if (snapshot.signingOrder === "MIXED" && signer.signingGroup === null) {
      problems.push({ code: "GROUP_MISSING", message: signer.name + " has no signing group.", recipientId: signer.id });
    }
    if (!signatures.some((field) => field.recipientId === signer.id)) {
      problems.push({ code: "SIGNATURE_MISSING", message: signer.name + " needs a signature field.", recipientId: signer.id });
    }
  }
  return problems;
}
