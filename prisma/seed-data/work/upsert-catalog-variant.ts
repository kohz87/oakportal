import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { CatalogVariantSeed } from "./service-catalog-seed-data";

// Creates one variant inside its family and links it to its deadline rules (display order follows the seed list). Create-only:
// a variant or link that exists is left as the firm has it (renamed, re-ordered, archived), never reset or brought back.
export async function upsertCatalogVariant(db: PrismaClient, workspaceId: string, familyId: string, seed: CatalogVariantSeed): Promise<void> {
  const variant = await db.serviceVariant.upsert({
    where: { workspaceId_code: { workspaceId, code: seed.code } },
    create: {
      workspaceId,
      familyId,
      code: seed.code,
      name: seed.name,
      serviceCadence: seed.cadence,
      version: seed.version,
      monitoringProfiles: seed.monitoring,
      isActive: true,
    },
    update: {},
    select: { id: true },
  });
  for (const [index, ruleCode] of seed.ruleCodes.entries()) {
    const rule = await db.deadlineRule.findFirst({ where: { workspaceId, code: ruleCode }, select: { id: true } });
    if (!rule) throw new Error("Seed bug: rule " + ruleCode + " is missing; seed the deadline rules first");
    await db.serviceVariantDeadlineRule.upsert({
      where: { serviceVariantId_ruleId: { serviceVariantId: variant.id, ruleId: rule.id } },
      create: {
        workspaceId,
        serviceVariantId: variant.id,
        ruleId: rule.id,
        enabledByDefault: true,
        parameterDefaults: {},
        scheduleDefaults: [],
        displayOrder: index,
      },
      update: {},
    });
  }
}
