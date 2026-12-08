import { randomUUID } from "node:crypto";
import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FILING_BATCH_SIZE, FILING_LEASE_MS } from "@/lib/sharepoint/sharepoint-constants";
import { takeableFilingWhere } from "./takeable-filing-where";

// Takes up to `limit` (default FILING_BATCH_SIZE) filings for this worker. Each is taken by one conditional update that sets a new claimToken and a lease, so two
// workers never hold the same filing, and a filing whose worker died is taken over once its lease has run out. A try is counted when it is taken.
export async function claimFilingRows(ctx: Ctx, now: Date = new Date(), limit: number = FILING_BATCH_SIZE): Promise<EsigningSharePointFiling[]> {
  const scoped = getScopedDb(ctx);
  const due = await scoped.esigningSharePointFiling.findMany({ where: takeableFilingWhere(now), orderBy: { availableAt: "asc" }, take: limit, select: { id: true } });
  const claimed: EsigningSharePointFiling[] = [];
  for (const { id } of due) {
    const claimToken = randomUUID();
    const taken = await scoped.esigningSharePointFiling.updateMany({
      where: { id, ...takeableFilingWhere(now) },
      data: { status: "PROCESSING", claimToken, claimedAt: now, leaseExpiresAt: new Date(now.getTime() + FILING_LEASE_MS), attempts: { increment: 1 } },
    });
    if (taken.count !== 1) continue;
    const row = await scoped.esigningSharePointFiling.findFirst({ where: { id, claimToken } });
    if (row) claimed.push(row);
  }
  return claimed;
}
