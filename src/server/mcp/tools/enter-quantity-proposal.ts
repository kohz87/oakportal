import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";
import { enterQuantitySchema } from "@/server/billing/schemas";
import { BILLING_QUANTITY_KEY } from "@/server/intake/appliers/billing-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes the quantity for a tiered billing occurrence. Nothing is priced until a person accepts it.
export const enterQuantityProposalTool = defineMcpTool({
  name: "enter_quantity_proposal",
  inputShape: {
    occurrenceId: z.string().trim().min(1).max(64),
    quantity: z.string().trim().min(1).max(20),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "billing", "update");
    const data = parseOrThrow(enterQuantitySchema, { id: args.occurrenceId, quantity: args.quantity });
    const row = await describeOccurrenceForAgent(ctx, data.id);
    if (row.status !== "OPEN") throw new ConflictError("Only an open occurrence can be priced.");
    return createAgentProposal(ctx, {
      resource: "billing",
      title: ("Enter quantity " + data.quantity + ": " + row.label).slice(0, 250),
      summary: "Proposed quantity " + data.quantity + " for a billing occurrence",
      companyId: row.companyId,
      changes: { op: "enterQuantity", occurrenceId: row.id, fromStatus: row.status, fromExpectedDay: row.expectedDay, fromQuantity: row.quantity },
      fields: [{ fieldKey: BILLING_QUANTITY_KEY, label: "Quantity for " + row.label, incomingValue: data.quantity, currentValue: row.quantity ?? "" }],
    });
  },
});
