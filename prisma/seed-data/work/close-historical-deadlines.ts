import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { closeDeadline } from "../../../src/server/deadlines/close-deadline";
import { HISTORICAL_CUTOFF, KEEP_OPEN_SEEDS } from "./client-service-seed-data";
import { findCompanyIdByUen } from "./find-company-id-by-uen";

// Closes every OPEN sample deadline due before the cutoff with the proof note "Filed (sample data)", through closeDeadline,
// except the ones listed in KEEP_OPEN_SEEDS (the latest of each, so the mockup's overdue annual return stays open).
// Only OPEN rows are touched, so a second run changes nothing. Returns how many were closed.
export async function closeHistoricalDeadlines(db: PrismaClient, ctx: Ctx): Promise<number> {
  const keep = new Set<string>();
  for (const seed of KEEP_OPEN_SEEDS) {
    const companyId = await findCompanyIdByUen(db, ctx.workspaceId, seed.uen);
    if (!companyId) continue;
    const latest = await db.deadlineOccurrence.findFirst({
      where: { workspaceId: ctx.workspaceId, companyId, milestoneKey: seed.milestoneKey, status: "OPEN", operativeDueDate: { lt: new Date(HISTORICAL_CUTOFF + "T00:00:00.000Z") } },
      orderBy: { operativeDueDate: "desc" },
      select: { id: true },
    });
    if (latest) keep.add(latest.id);
  }
  const rows = await db.deadlineOccurrence.findMany({
    where: { workspaceId: ctx.workspaceId, status: "OPEN", operativeDueDate: { lt: new Date(HISTORICAL_CUTOFF + "T00:00:00.000Z") } },
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  let closed = 0;
  for (const row of rows) {
    if (keep.has(row.id)) continue;
    await closeDeadline(ctx, { deadlineId: row.id, proofNote: "Filed (sample data)" });
    closed += 1;
  }
  return closed;
}
