import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { applySeedDeadlineActions, type DeadlineActionTally } from "./apply-seed-deadline-actions";
import { applySeedServiceState } from "./apply-seed-service-state";
import { closeHistoricalDeadlines } from "./close-historical-deadlines";
import { ASSIGNMENT_SEEDS } from "./client-service-seed-data";
import { assignSeedService } from "./assign-seed-service";
import { findCompanyIdByUen } from "./find-company-id-by-uen";
import { resolveWorkSeedCtx } from "./resolve-work-seed-ctx";

// Assigns the mockup's services to the seeded companies through assignServiceVariant, generates cycles and deadlines
// through generateServiceCycles, then closes and waives the fixed set of filed deadlines and closes the rest of the historical ones ("Filed (sample data)"). Needs the companies,
// the catalog and the deadline rules seeded first. ctxFactory builds the base ctx (pass makeSystemCtx).
export async function seedClientServices(
  db: PrismaClient,
  workspaceId: string,
  ctxFactory: (workspaceId: string, actorName: string) => Ctx,
): Promise<DeadlineActionTally> {
  const ctx = await resolveWorkSeedCtx(db, workspaceId, ctxFactory(workspaceId, "Oaktree seed"));
  for (const seed of ASSIGNMENT_SEEDS) {
    const companyId = await findCompanyIdByUen(db, workspaceId, seed.uen);
    if (!companyId) throw new Error("Seed bug: company " + seed.uen + " is missing; seed the companies first");
    const variant = await db.serviceVariant.findFirst({ where: { workspaceId, code: seed.variant }, select: { id: true } });
    if (!variant) throw new Error("Seed bug: variant " + seed.variant + " is missing; seed the catalog first");
    const serviceId = await assignSeedService(db, ctx, companyId, variant.id, seed.start);
    await applySeedServiceState(db, ctx, serviceId, seed);
  }
  const tally = await applySeedDeadlineActions(db, ctx);
  tally.closed += await closeHistoricalDeadlines(db, ctx);
  return tally;
}
