import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import {
  DELETE_KIND_LABEL,
  DELETE_KIND_RESOURCE,
  RECORD_DELETE_KINDS,
} from "@/server/intake/appliers/record-delete-kinds";
import { DELETE_REASON_KEY, DELETE_RECORD_KEY } from "@/server/intake/appliers/agency-field-keys";
import { loadDeleteRecord } from "../delete-record-label";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// A delete is proposed, never done: the record goes to the recycle bin only after a person with its delete permission approves.
// There is no purge here, and no restore anywhere. The approver sees the record and the reason, and decides each one.
export const deleteRecordProposalTool = defineMcpTool({
  name: "delete_record_proposal",
  inputShape: {
    kind: z.enum(RECORD_DELETE_KINDS).describe("vault is a document of the vault, partial is a section of the library."),
    id: z.string().trim().min(1).max(64),
    reason: z.string().trim().min(1).max(300),
  },
  run: async (ctx, args) => {
    const resource = DELETE_KIND_RESOURCE[args.kind];
    await requirePermission(ctx, resource, "delete");
    const record = await loadDeleteRecord(ctx, args.kind, args.id);
    const kindLabel = DELETE_KIND_LABEL[args.kind];
    return createAgentProposal(ctx, {
      resource,
      title: "Move to the recycle bin: " + record.label,
      summary: "Proposed moving " + kindLabel + " " + record.label + " to the recycle bin.",
      companyId: record.companyId,
      changes: { op: "deleteRecord", kind: args.kind, id: args.id },
      fields: [
        { fieldKey: DELETE_RECORD_KEY, label: "Move " + kindLabel + " " + record.label + " to the recycle bin", incomingValue: record.label },
        { fieldKey: DELETE_REASON_KEY, label: "Reason", incomingValue: args.reason },
      ],
    });
  },
});
