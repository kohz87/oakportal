import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";
import { deferOccurrenceSchema } from "@/server/billing/schemas";
import { BILLING_DEFER_DATE_KEY, BILLING_DEFER_REASON_KEY } from "@/server/intake/appliers/billing-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes moving an open billing occurrence to a later expected date. The calculated date is kept, as it is for a person.
export const deferOccurrenceProposalTool = defineMcpTool({
  name: "defer_occurrence_proposal",
  inputShape: {
    occurrenceId: z.string().trim().min(1).max(64),
    date: z.string().trim().min(10).max(10),
    reason: z.string().trim().min(3).max(1000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "billing", "update");
    const data = parseOrThrow(deferOccurrenceSchema, { id: args.occurrenceId, date: args.date, reason: args.reason });
    const row = await describeOccurrenceForAgent(ctx, data.id);
    if (row.status !== "OPEN") throw new ConflictError("Only an open occurrence can be deferred.");
    return createAgentProposal(ctx, {
      resource: "billing",
      title: ("Move " + row.label + " to " + data.date).slice(0, 250),
      summary: "Proposed moving a billing occurrence to " + data.date,
      companyId: row.companyId,
      changes: { op: "deferOccurrence", occurrenceId: row.id, fromStatus: row.status, fromExpectedDay: row.expectedDay },
      fields: [
        { fieldKey: BILLING_DEFER_DATE_KEY, label: "Move to " + data.date + " (now " + row.expectedDay + ")", incomingValue: data.date },
        { fieldKey: BILLING_DEFER_REASON_KEY, label: "Reason for moving", incomingValue: data.reason },
      ],
    });
  },
});
