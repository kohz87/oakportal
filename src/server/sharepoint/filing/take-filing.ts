import { randomUUID } from "node:crypto";
import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FILING_LEASE_MS } from "@/lib/sharepoint/sharepoint-constants";
import { closeStaleGeneratedFiling } from "./close-stale-generated-filing";
import { takeableFilingWhere } from "./takeable-filing-where";

// Takes one filing for this worker with one conditional update (a new claimToken and a lease; a try is counted). "lost" when another worker got it first, "stale" when
// it was a generated document's filing for a version since reopened (it is closed or sent to a person, never uploaded), else the row.
export async function takeFiling(ctx: Ctx, id: string, now: Date): Promise<EsigningSharePointFiling | "lost" | "stale"> {
  const scoped = getScopedDb(ctx);
  const claimToken = randomUUID();
  const taken = await scoped.esigningSharePointFiling.updateMany({
    where: { id, ...takeableFilingWhere(now) },
    data: { status: "PROCESSING", claimToken, claimedAt: now, leaseExpiresAt: new Date(now.getTime() + FILING_LEASE_MS), attempts: { increment: 1 } },
  });
  if (taken.count !== 1) return "lost";
  const row = await scoped.esigningSharePointFiling.findFirst({ where: { id, claimToken } });
  if (!row) return "lost";
  const stale = await closeStaleGeneratedFiling(ctx, row);
  return stale === "closed" || stale === "review" ? "stale" : row;
}
