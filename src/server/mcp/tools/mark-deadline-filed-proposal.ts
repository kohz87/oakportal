import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { DEADLINE_PROOF_KEY, DEADLINE_STATUS_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { findDeadlineOrThrow } from "@/server/deadlines/find-deadline-or-throw";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes marking an open deadline filed, with a proof note. Closing with a stored file is not offered to agents.
export const markDeadlineFiledProposalTool = defineMcpTool({
  name: "mark_deadline_filed_proposal",
  inputShape: {
    deadlineId: z.string().trim().min(1).max(64),
    proofNote: z.string().trim().min(1).max(2000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "deadlines", "update");
    const row = await findDeadlineOrThrow(getScopedDb(ctx), args.deadlineId);
    if (row.status !== "OPEN") throw new ConflictError("Only an open deadline can be closed.");
    return createAgentProposal(ctx, {
      resource: "deadlines",
      title: "Mark deadline filed: " + row.milestoneKey,
      summary: "Proposed closing the " + row.milestoneKey + " deadline with a proof note",
      companyId: row.companyId,
      changes: { op: "markDeadlineFiled", deadlineId: row.id, fromDueDay: row.operativeDueDate.toISOString().slice(0, 10) },
      fields: [
        { fieldKey: DEADLINE_STATUS_KEY, label: "Status", incomingValue: "COMPLETED" },
        { fieldKey: DEADLINE_PROOF_KEY, label: "Proof of filing", incomingValue: args.proofNote },
      ],
    });
  },
});
