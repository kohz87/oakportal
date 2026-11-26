import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createSeedPipeline } from "./create-seed-pipeline";
import { PIPELINE_SEEDS } from "./pipeline-seed-data";
import { resolveWorkSeedCtx } from "./resolve-work-seed-ctx";

// Pipelines and their published versions, through the pipeline services. A pipeline that already exists is skipped.
export async function seedPipelines(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  const resolved = await resolveWorkSeedCtx(db, workspaceId, ctx);
  for (const seed of PIPELINE_SEEDS) {
    const existing = await db.taskPipeline.findFirst({ where: { workspaceId, name: seed.name, deletedAt: null }, select: { id: true } });
    if (existing) continue;
    await createSeedPipeline(resolved, seed);
  }
}
