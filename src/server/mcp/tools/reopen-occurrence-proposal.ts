import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";
import { reopenOccurrenceSchema } from "@/server/billing/schemas";
import { BILLING_REOPEN_KEY } from "@/server/intake/appliers/billing-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes putting a billed or waived occurrence back to open. The billed or waiver details are cleared only when a person accepts.
export const reopenOccurrenceProposalTool = defineMcpTool({
  name: "reopen_occurrence_proposal",
  inputShape: {
    occurrenceId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "billing", "update");
    const data = parseOrThrow(reopenOccurrenceSchema, { id: args.occurrenceId });
    const row = await describeOccurrenceForAgent(ctx, data.id);
    if (row.status !== "BILLED" && row.status !== "WAIVED") throw new ConflictError("Only a billed or waived occurrence can be reopened.");
    return createAgentProposal(ctx, {
      resource: "billing",
      title: ("Reopen " + row.label).slice(0, 250),
      summary: "Proposed reopening a " + row.status.toLowerCase() + " billing occurrence",
      companyId: row.companyId,
      changes: { op: "reopenOccurrence", occurrenceId: row.id, fromStatus: row.status, fromExpectedDay: row.expectedDay },
      fields: [{ fieldKey: BILLING_REOPEN_KEY, label: "Reopen " + row.label, incomingValue: "OPEN" }],
    });
  },
});
