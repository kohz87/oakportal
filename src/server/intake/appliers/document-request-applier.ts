import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { createAndSendDocumentRequest } from "@/server/requests/create-and-send-document-request";
import type { IntakeApplier } from "./intake-applier";
import {
  DOCUMENT_REQUEST_DUE_DATE_KEY,
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
} from "./field-keys";
import { toDocumentRequestInput } from "./to-document-request-input";

const CLAIMED = new Set([
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_DUE_DATE_KEY,
]);

// The audit row that marks a proposal's request as sent. Its proposalId is the idempotency key.
export const DOCUMENT_REQUEST_SENT_ACTION = "INTAKE_DOCUMENT_REQUEST_SENT";

// An agent's document-request proposal: accepting its document list and its recipients (and, if the approver wants them, its
// message and due date) creates the request and sends it, as the approving person, to those recipients only. The proposal id is
// the idempotency key: if the request already went out for this proposal nothing is sent again.
export const documentRequestApplier: IntakeApplier = {
  id: "document-request",
  claimsField: (fieldKey) => CLAIMED.has(fieldKey),
  async apply(ctx, proposal, fields) {
    const scoped = getScopedDb(ctx);
    const already = await scoped.auditLog.findFirst({ where: { proposalId: proposal.id, action: DOCUMENT_REQUEST_SENT_ACTION }, select: { id: true } });
    if (already) return;
    const sent = await createAndSendDocumentRequest(ctx, await toDocumentRequestInput(ctx, proposal, fields));
    await scoped.$transaction((tx) =>
      writeAudit(tx, ctx, {
        action: DOCUMENT_REQUEST_SENT_ACTION,
        resource: "intake",
        resourceId: proposal.id,
        summary: "Sent the document request from " + (proposal.title ?? "an intake item") + " to " + sent.sent + " recipient(s)",
        after: { requestId: sent.id },
        proposalId: proposal.id,
      }),
    );
  },
};
