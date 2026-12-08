import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FILING_BATCH_SIZE } from "@/lib/sharepoint/sharepoint-constants";
import { sendWornOutFilingsToReview } from "./send-worn-out-filings-to-review";
import { takeableFilingWhere } from "./takeable-filing-where";
import { takeFiling } from "./take-filing";

// Stale filings closed in one call before it gives up looking for more (a safety cap).
const MAX_PASSES = 20;

// Takes up to `limit` (default FILING_BATCH_SIZE) filings for this worker, so two workers never hold the same filing, and a filing whose worker died is taken
// over once its lease has run out (one with every try used goes to a person instead). A filing of a document that was reopened since is closed instead of taken, and the next due one is looked at, so one stale
// filing never holds up the ones behind it.
export async function claimFilingRows(ctx: Ctx, now: Date = new Date(), limit: number = FILING_BATCH_SIZE): Promise<EsigningSharePointFiling[]> {
  const scoped = getScopedDb(ctx);
  const claimed: EsigningSharePointFiling[] = [];
  await sendWornOutFilingsToReview(ctx, now);
  for (let pass = 0; pass < MAX_PASSES && claimed.length < limit; pass++) {
    const due = await scoped.esigningSharePointFiling.findMany({ where: takeableFilingWhere(now), orderBy: { availableAt: "asc" }, take: limit - claimed.length, select: { id: true } });
    if (due.length === 0) break;
    let closedAny = false;
    for (const { id } of due) {
      const result = await takeFiling(ctx, id, now);
      if (result === "stale") closedAny = true;
      else if (result !== "lost") claimed.push(result);
    }
    if (!closedAny) break;
  }
  return claimed;
}
