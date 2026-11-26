import type { SeedDb } from "./types";
import { ACRA_DATA_AS_OF, ACRA_ENTITY_SEEDS } from "./acra-entities-data";

// Upserts the made-up ACRA register rows by workspaceId + uen and drops older sample rows no longer in the list. Safe to run repeatedly.
export async function seedAcraEntities(db: SeedDb, workspaceId: string): Promise<void> {
  await db.acraEntity.deleteMany({ where: { workspaceId, uen: { notIn: ACRA_ENTITY_SEEDS.map((seed) => seed.uen) } } });
  for (const seed of ACRA_ENTITY_SEEDS) {
    const fields = { ...seed, dataAsOf: ACRA_DATA_AS_OF };
    await db.acraEntity.upsert({
      where: { workspaceId_uen: { workspaceId, uen: seed.uen } },
      create: { workspaceId, ...fields },
      update: fields,
    });
  }
}
