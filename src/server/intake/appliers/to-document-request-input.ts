import { AppError } from "@/lib/errors";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import type { Ctx } from "@/lib/ctx/types";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { DOCUMENT_REQUEST_ITEMS_KEY, DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./field-keys";
import { readRequestRecipients } from "./read-request-recipients";

// The createAndSendDocumentRequest input for an agent's document-request proposal (propose.ts shape). The documents come from the
// accepted field, the message and due date from changes. The request goes only to the recipients the approver accepted in the
// recipients field, and only while each is still a linked contact with that same email address. A proposal with no accepted
// recipients is refused: nobody is mailed who was not shown.
export async function toDocumentRequestInput(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]) {
  if (!proposal.companyId) throw new AppError("Link this item to a company before applying it.", "NO_COMPANY", 422);
  const changes = proposal.changes && typeof proposal.changes === "object" && !Array.isArray(proposal.changes)
    ? (proposal.changes as Record<string, unknown>)
    : {};
  const incoming = fields.find((field) => field.fieldKey === DOCUMENT_REQUEST_ITEMS_KEY)?.incomingValue ?? changes.items;
  const items = Array.isArray(incoming) ? incoming.filter((item): item is string => typeof item === "string") : [];
  if (items.length === 0) throw new AppError("This proposal lists no documents to request.", "CHANGES_INVALID", 422);
  const proposed = readRequestRecipients(fields.find((field) => field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY)?.incomingValue);
  if (proposed.length === 0) {
    throw new AppError(
      "Accept the recipients shown on this proposal, or send the request from the company's Documents tab. Nobody is mailed who is not listed.",
      "NO_RECIPIENTS",
      422,
    );
  }
  const current = await listRequestContacts(ctx, proposal.companyId);
  const recipientContactIds = proposed
    .filter((p) => current.some((c) => c.contactId === p.contactId && c.email.toLowerCase() === p.email.toLowerCase()))
    .map((p) => p.contactId);
  if (recipientContactIds.length === 0) {
    throw new AppError("The listed recipients no longer match this client's contacts. Reject this proposal and request again.", "NO_RECIPIENTS", 422);
  }
  return {
    companyId: proposal.companyId,
    items,
    message: typeof changes.message === "string" ? changes.message : null,
    dueDate: typeof changes.dueDate === "string" ? changes.dueDate.slice(0, 10) : null,
    reminderIntervalDays: 0 as const,
    recipientContactIds: [...new Set(recipientContactIds)],
  };
}
