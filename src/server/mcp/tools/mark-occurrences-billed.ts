import { z } from "zod";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// Marks open billing occurrences billed now, without approval. Rows that are not open are skipped and counted, not changed.
// The billed day defaults to today in Singapore, the day a person would have picked.
export const markOccurrencesBilledTool = defineMcpTool({
  name: "mark_occurrences_billed",
  inputShape: {
    occurrenceIds: z.array(z.string().trim().min(1).max(64)).min(1).max(100),
    invoiceRef: z.string().trim().min(1).max(200).optional(),
    billedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: (ctx, args) =>
    markOccurrencesBilled(ctx, {
      ids: args.occurrenceIds,
      billedDate: args.billedOn ?? singaporeDayKey(new Date()),
      externalReference: args.invoiceRef ?? null,
    }),
});
