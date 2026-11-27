import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createSeedPipeline } from "./create-seed-pipeline";
import { PIPELINE_SEEDS } from "./pipeline-seed-data";

// Pipelines and their published versions, through the pipeline services. A pipeline that already exists, even one the firm deleted, is skipped (never recreated).
export async function seedPipelines(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  for (const seed of PIPELINE_SEEDS) {
    const existing = await db.taskPipeline.findFirst({ where: { workspaceId, name: seed.name }, select: { id: true } });
    if (existing) continue;
    await createSeedPipeline(ctx, seed);
  }
}
