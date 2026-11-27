import type { PrismaClient } from "../../../src/generated/prisma/client";
import { CATALOG_FAMILY_SEEDS } from "./service-catalog-seed-data";
import { upsertCatalogVariant } from "./upsert-catalog-variant";

// Service families and their variants with the deadline rules each variant starts. Needs the rules seeded first. Create-only:
// a family the firm renamed or re-ordered keeps its name and order.
export async function seedServiceCatalog(db: PrismaClient, workspaceId: string): Promise<void> {
  for (const family of CATALOG_FAMILY_SEEDS) {
    const row = await db.serviceFamily.upsert({
      where: { workspaceId_code: { workspaceId, code: family.code } },
      create: { workspaceId, code: family.code, name: family.name, displayOrder: family.displayOrder, isActive: true },
      update: {},
      select: { id: true },
    });
    for (const variant of family.variants) {
      await upsertCatalogVariant(db, workspaceId, row.id, variant);
    }
  }
}
