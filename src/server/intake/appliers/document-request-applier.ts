import { countNoun } from "@/lib/labels/count-noun";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { discardDraftRequest } from "@/server/requests/discard-draft-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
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
    const created = await createDocumentRequest(ctx, await toDocumentRequestInput(ctx, proposal, fields));
    let sentCount = 0;
    let warning = "";
    try {
      sentCount = (await sendDocumentRequest(ctx, created.id)).sent;
    } catch (err) {
      const row = await scoped.clientRequest.findFirst({ where: { id: created.id }, select: { sentAt: true } });
      if (!row?.sentAt) {
        await discardDraftRequest(ctx, created.id).catch(() => false);
        throw err;
      }
      // Partly sent: the request is live and some recipients have the link. Retrying would mail them again, so the
      // proposal counts as applied and the audit row carries the warning.
      const total = await scoped.documentRequestRecipient.count({ where: { requestId: created.id } });
      sentCount = await scoped.documentRequestRecipient.count({ where: { requestId: created.id, notifiedAt: { not: null } } });
      warning = " (warning: only " + sentCount + " of " + countNoun(total, "recipient") + " could be emailed; check the outbox)";
    }
    await scoped.$transaction((tx) =>
      writeAudit(tx, ctx, {
        action: DOCUMENT_REQUEST_SENT_ACTION,
        resource: "intake",
        resourceId: proposal.id,
        summary: "Sent the document request from " + (proposal.title ?? "an intake item") + " to " + sentCount + " recipient(s)" + warning,
        after: { requestId: created.id },
        proposalId: proposal.id,
      }),
    );
  },
};
