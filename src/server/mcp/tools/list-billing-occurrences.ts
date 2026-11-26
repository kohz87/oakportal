import { z } from "zod";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { BILLING_STATUS_TABS } from "@/server/billing/billing-constants";
import { defineMcpTool } from "../define-mcp-tool";

const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const listBillingOccurrencesTool = defineMcpTool({
  name: "list_billing_occurrences",
  inputShape: {
    tab: z.enum(BILLING_STATUS_TABS).optional(),
    companyId: z.string().trim().min(1).max(64).optional(),
    from: DAY.optional(),
    to: DAY.optional(),
    q: z.string().trim().max(200).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: (ctx, { limit, ...args }) => listBillingOccurrences(ctx, args, { limit: limit ?? 50 }),
});
