import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { closeDeadline } from "../../../src/server/deadlines/close-deadline";
import { waiveDeadline } from "../../../src/server/deadlines/waive-deadline";
import { CLOSE_SEEDS, WAIVE_SEEDS } from "./client-service-seed-data";
import { findCompanyIdByUen } from "./find-company-id-by-uen";
import { findSeedDeadline } from "./find-seed-deadline";

export type DeadlineActionTally = { closed: number; waived: number; missing: string[] };

// Closes and waives a fixed set of seeded deadlines through closeDeadline and waiveDeadline. Only OPEN rows are acted on,
// so a second run changes nothing.
export async function applySeedDeadlineActions(db: PrismaClient, ctx: Ctx): Promise<DeadlineActionTally> {
  const tally: DeadlineActionTally = { closed: 0, waived: 0, missing: [] };
  for (const seed of CLOSE_SEEDS) {
    const companyId = await findCompanyIdByUen(db, ctx.workspaceId, seed.uen);
    const row = companyId ? await findSeedDeadline(db, ctx.workspaceId, companyId, seed.milestoneKey, seed.dueDate) : null;
    if (!row) {
      tally.missing.push(seed.uen + " " + seed.milestoneKey + " " + seed.dueDate);
      continue;
    }
    if (row.status !== "OPEN") continue;
    await closeDeadline(ctx, { deadlineId: row.id, proofNote: seed.proofNote });
    tally.closed += 1;
  }
  for (const seed of WAIVE_SEEDS) {
    const companyId = await findCompanyIdByUen(db, ctx.workspaceId, seed.uen);
    const row = companyId ? await findSeedDeadline(db, ctx.workspaceId, companyId, seed.milestoneKey, seed.dueDate) : null;
    if (!row) {
      tally.missing.push(seed.uen + " " + seed.milestoneKey + " " + seed.dueDate);
      continue;
    }
    if (row.status !== "OPEN") continue;
    await waiveDeadline(ctx, { deadlineId: row.id, reason: seed.reason });
    tally.waived += 1;
  }
  return tally;
}
