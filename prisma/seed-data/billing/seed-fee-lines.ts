import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { applyDefaultFeeLines } from "../../../src/server/billing/apply-default-fee-lines";
import { ASSIGNMENT_SEEDS } from "../work/client-service-seed-data";
import { UNBILLED_SERVICE_SEED } from "./billing-seed-data";

// Gives each seeded client service its variant's default fee lines, except the one left unbilled on purpose.
// Returns how many fee lines were created.
export async function seedFeeLines(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<number> {
  let created = 0;
  for (const seed of ASSIGNMENT_SEEDS) {
    if (seed.uen === UNBILLED_SERVICE_SEED.uen && seed.variant === UNBILLED_SERVICE_SEED.variant) continue;
    const company = await db.company.findFirst({ where: { workspaceId, uen: seed.uen }, select: { id: true } });
    if (!company) throw new Error("Seed bug: company " + seed.uen + " is missing");
    const service = await db.clientService.findFirst({
      where: { workspaceId, companyId: company.id, serviceVariant: { code: seed.variant }, deletedAt: null },
      select: { id: true },
    });
    if (!service) continue;
    created += await getScopedDb(ctx).$transaction((tx) => applyDefaultFeeLines(tx, ctx, { clientServiceId: service.id }));
  }
  return created;
}
