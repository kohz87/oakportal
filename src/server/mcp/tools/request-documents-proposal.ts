import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { REQUEST_RESOURCE } from "@/server/requests/request-resource";
import { assertLiveCompany } from "../assert-live-company";
import { createAgentProposal, type AgentProposalField } from "../propose";
import {
  DOCUMENT_REQUEST_DUE_DATE_KEY,
  DOCUMENT_REQUEST_FIELDS_VERSION,
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
} from "@/server/intake/appliers/field-keys";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { defineMcpTool } from "../define-mcp-tool";

// createDocumentRequest refuses agents, so the request is proposed here, one ProposalField for each thing that will be sent: the
// documents, the message and the due date (when given), and the recipients (the company's primary contacts with an email, kept as
// contact id and the email address shown, so the request is mailed only if that address is still the contact's at approval time). The approver sees and
// decides every one, and only what is accepted is used.
export const requestDocumentsProposalTool = defineMcpTool({
  name: "request_documents_proposal",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    items: z.array(z.string().trim().min(1).max(200)).min(1).max(30),
    message: z.string().trim().max(2000).optional(),
    dueDate: z.iso.date().optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, REQUEST_RESOURCE, "create");
    await assertLiveCompany(ctx, args.companyId);
    const recipients = await listPrimaryRequestContacts(ctx, args.companyId);
    const names = args.items.join(", ");
    const fields: AgentProposalField[] = [
      { fieldKey: DOCUMENT_REQUEST_ITEMS_KEY, label: "Documents to request", incomingValue: args.items },
      { fieldKey: DOCUMENT_REQUEST_RECIPIENTS_KEY, label: "Send to", incomingValue: recipients.map(({ contactId, email }) => ({ contactId, email })) },
    ];
    if (args.message) fields.push({ fieldKey: DOCUMENT_REQUEST_MESSAGE_KEY, label: "Message to the client", incomingValue: args.message });
    if (args.dueDate) fields.push({ fieldKey: DOCUMENT_REQUEST_DUE_DATE_KEY, label: "Due date", incomingValue: args.dueDate });
    return createAgentProposal(ctx, {
      resource: "vault",
      title: "Documents from client: " + names.slice(0, 120),
      summary: "Proposed a document request: " + names.slice(0, 160),
      companyId: args.companyId,
      changes: { op: "createDocumentRequest", companyId: args.companyId, fieldsVersion: DOCUMENT_REQUEST_FIELDS_VERSION },
      fields,
    });
  },
});
