import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { REQUEST_RESOURCE } from "@/server/requests/request-resource";
import { assertLiveCompany } from "../assert-live-company";
import { createAgentProposal } from "../propose";
import { DOCUMENT_REQUEST_ITEMS_KEY, DOCUMENT_REQUEST_RECIPIENTS_KEY } from "@/server/intake/appliers/field-keys";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { defineMcpTool } from "../define-mcp-tool";

// createDocumentRequest refuses agents, so the request is proposed here with its own ProposalField. A person completes the
// recipients (the company primary contacts with an email, listed in their own field) when they approve it.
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
    return createAgentProposal(ctx, {
      resource: "vault",
      title: "Documents from client: " + names.slice(0, 120),
      summary: "Proposed a document request: " + names.slice(0, 160),
      companyId: args.companyId,
      changes: { op: "createDocumentRequest", companyId: args.companyId, items: args.items, message: args.message ?? null, dueDate: args.dueDate ?? null },
      fields: [
        { fieldKey: DOCUMENT_REQUEST_ITEMS_KEY, label: "Documents to request", incomingValue: args.items },
        { fieldKey: DOCUMENT_REQUEST_RECIPIENTS_KEY, label: "Send to", incomingValue: recipients.map(({ contactId, name, email }) => ({ contactId, name, email })) },
      ],
    });
  },
});
