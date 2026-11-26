import { AppError } from "@/lib/errors";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import type { Ctx } from "@/lib/ctx/types";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import {
  DOCUMENT_REQUEST_DUE_DATE_KEY,
  DOCUMENT_REQUEST_FIELDS_VERSION,
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
} from "./field-keys";
import { readAcceptedText } from "./read-accepted-text";
import { readChangeValue } from "./read-change-value";
import { readRequestRecipients } from "./read-request-recipients";
import { sameEmail } from "./same-email";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// The createAndSendDocumentRequest input for an agent's document-request proposal (propose.ts shape). Everything comes from the
// ACCEPTED fields and nothing else: the documents, the message and the due date (each its own field the approver saw; a rejected
// or missing one is none, never a fallback to the proposal's stored changes). The request goes only to the accepted recipients,
// and only while each is still a linked contact whose email is the one shown (otherwise the apply is refused). Proposals made before the message and due date became
// fields are refused, and so is one with no accepted documents or no accepted recipients: nobody is mailed who was not shown.
export async function toDocumentRequestInput(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]) {
  if (proposal.sourceKind !== "AGENT" || readChangeValue(proposal.changes, "op") !== "createDocumentRequest") {
    throw new AppError("Only an agent's document request can be sent from here.", "NOT_A_REQUEST", 422);
  }
  if (!proposal.companyId) throw new AppError("Link this item to a company before applying it.", "NO_COMPANY", 422);
  if (readChangeValue(proposal.changes, "fieldsVersion") !== DOCUMENT_REQUEST_FIELDS_VERSION) {
    throw new AppError(
      "This document request was made before its message and due date could be reviewed. Reject it and ask for it again.",
      "REQUEST_OUTDATED",
      422,
    );
  }
  const incoming = fields.find((field) => field.fieldKey === DOCUMENT_REQUEST_ITEMS_KEY)?.incomingValue;
  const items = Array.isArray(incoming) ? incoming.filter((item): item is string => typeof item === "string") : [];
  if (items.length === 0) {
    throw new AppError("Accept the documents to request. Nothing is sent without an accepted document list.", "NO_ITEMS", 422);
  }
  const proposed = readRequestRecipients(fields.find((field) => field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY)?.incomingValue);
  if (proposed.length === 0) {
    throw new AppError(
      "Accept the recipients shown on this proposal, or send the request from the company's Documents tab. Nobody is mailed who is not listed.",
      "NO_RECIPIENTS",
      422,
    );
  }
  const current = await listRequestContacts(ctx, proposal.companyId);
  const stillLinked = proposed.flatMap((p) => {
    const live = current.find((c) => c.contactId === p.contactId);
    return live ? [{ proposed: p, live }] : [];
  });
  // Mail goes only to the address the approver was shown. A contact whose email changed since (or a proposal that kept no
  // address) is refused outright rather than mailed at an address nobody saw.
  if (stillLinked.some(({ proposed: p, live }) => p.email === null || !sameEmail(p.email, live.email))) {
    throw new AppError(
      "A recipient's email address is not the one shown when this was proposed. Nothing was sent. Reject this proposal and request again.",
      "RECIPIENT_CHANGED",
      422,
    );
  }
  const recipientContactIds = stillLinked.map(({ proposed: p }) => p.contactId);
  if (recipientContactIds.length === 0) {
    throw new AppError("The listed recipients no longer match this client's contacts. Reject this proposal and request again.", "NO_RECIPIENTS", 422);
  }
  const dueDate = readAcceptedText(fields, DOCUMENT_REQUEST_DUE_DATE_KEY);
  return {
    companyId: proposal.companyId,
    items,
    message: readAcceptedText(fields, DOCUMENT_REQUEST_MESSAGE_KEY),
    dueDate: dueDate && ISO_DAY.test(dueDate) ? dueDate : null,
    reminderIntervalDays: 0 as const,
    recipientContactIds: [...new Set(recipientContactIds)],
  };
}
