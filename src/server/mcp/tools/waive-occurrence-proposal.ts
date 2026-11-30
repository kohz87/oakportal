import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";
import { waiveOccurrenceSchema } from "@/server/billing/schemas";
import { BILLING_WAIVE_REASON_KEY } from "@/server/intake/appliers/billing-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes waiving an open billing occurrence with a reason. Nothing is waived until a person accepts it.
export const waiveOccurrenceProposalTool = defineMcpTool({
  name: "waive_occurrence_proposal",
  inputShape: {
    occurrenceId: z.string().trim().min(1).max(64),
    reason: z.string().trim().min(3).max(1000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "billing", "update");
    const data = parseOrThrow(waiveOccurrenceSchema, { id: args.occurrenceId, reason: args.reason });
    const row = await describeOccurrenceForAgent(ctx, data.id);
    if (row.status !== "OPEN") throw new ConflictError("Only an open occurrence can be waived.");
    return createAgentProposal(ctx, {
      resource: "billing",
      title: ("Waive " + row.label).slice(0, 250),
      summary: "Proposed waiving a billing occurrence: " + data.reason,
      companyId: row.companyId,
      changes: { op: "waiveOccurrence", occurrenceId: row.id, fromStatus: row.status, fromExpectedDay: row.expectedDay },
      fields: [{ fieldKey: BILLING_WAIVE_REASON_KEY, label: "Waive " + row.label + ": reason", incomingValue: data.reason }],
    });
  },
});
