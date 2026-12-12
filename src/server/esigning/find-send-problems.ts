import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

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
  documents: { id: string; fileName: string }[];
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
  assignments: { recipientId: string; documentId: string }[];
  fields: { recipientId: string; documentId: string; type: string }[];
}

// The rules a draft must pass before it can be sent. Pure, so it is tested without a database.
export function findSendProblems(snapshot: SendSnapshot, now: Date = new Date()): SendProblem[] {
  const problems: SendProblem[] = [];
  if (snapshot.status !== "DRAFT") {
    problems.push({ code: "NOT_DRAFT", message: "Only a draft can be sent." });
  }
  if (!snapshot.expiryDays && snapshot.expiresAt && snapshot.expiresAt.getTime() <= now.getTime()) {
    problems.push({
      code: "EXPIRY_PASSED",
      message: "The expiry date of this draft, " + formatDateTimeSgt(snapshot.expiresAt) + ", has passed. Choose a new expiry in the wizard before sending.",
    });
  }
  if (snapshot.documents.length === 0) {
    problems.push({ code: "NO_DOCUMENTS", message: "Add at least one document." });
  }
  const signers = snapshot.recipients.filter((recipient) => recipient.type === "SIGNER");
  if (signers.length === 0) {
    problems.push({ code: "NO_SIGNERS", message: "Add at least one signer." });
  }
  for (const document of snapshot.documents) {
    const assigned = snapshot.assignments.filter((row) => row.documentId === document.id);
    if (assigned.length === 0) {
      problems.push({
        code: "DOCUMENT_WITHOUT_SIGNER",
        message: document.fileName + " has no signer.",
        envelopeDocumentId: document.id,
      });
    }
  }
  for (const signer of signers) {
    if (snapshot.deliveryMethod === "EMAIL" && !signer.email) {
      problems.push({ code: "EMAIL_REQUIRED", message: signer.name + " needs an email address to receive the email.", recipientId: signer.id });
    }
    if (signer.requiresAccessCode && !signer.email && snapshot.deliveryMethod !== "EMAIL") {
      problems.push({ code: "ACCESS_CODE_EMAIL_REQUIRED", message: signer.name + " needs an email address to receive the access code.", recipientId: signer.id });
    }
    if (snapshot.signingOrder === "SEQUENTIAL" && signer.signingOrder === null) {
      problems.push({ code: "SIGNING_ORDER_MISSING", message: signer.name + " has no signing step.", recipientId: signer.id });
    }
    if (snapshot.signingOrder === "MIXED" && signer.signingGroup === null) {
      problems.push({ code: "GROUP_MISSING", message: signer.name + " has no signing group.", recipientId: signer.id });
    }
    const signed = snapshot.assignments.filter((row) => row.recipientId === signer.id);
    if (signed.length === 0) {
      problems.push({ code: "NO_DOCUMENTS_FOR_SIGNER", message: signer.name + " signs no document.", recipientId: signer.id });
    }
    for (const assignment of signed) {
      const hasSignature = snapshot.fields.some(
        (field) => field.recipientId === signer.id && field.documentId === assignment.documentId && field.type === "SIGNATURE",
      );
      if (!hasSignature) {
        const document = snapshot.documents.find((entry) => entry.id === assignment.documentId);
        problems.push({
          code: "SIGNATURE_MISSING",
          message: signer.name + " needs a signature field on " + (document?.fileName ?? "a document") + ".",
          recipientId: signer.id,
          envelopeDocumentId: assignment.documentId,
        });
      }
    }
  }
  return problems;
}
