import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { advanceSeedTask } from "./advance-seed-task";
import { createSeedTask } from "./create-seed-task";
import { findCompanyIdByUen } from "./find-company-id-by-uen";
import { findLatestPublishedVersionId } from "./find-latest-published-version-id";
import { findMemberIdByName } from "./find-member-id-by-name";
import { resolveWorkSeedCtx } from "./resolve-work-seed-ctx";
import { TASK_SEEDS } from "./task-seed-data";

// Tasks from the mockup plus a few made-up ones, created from the newest published pipeline version and worked
// through completeTaskStage. Needs the companies, users and pipelines seeded first.
export async function seedTasks(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  const resolved = await resolveWorkSeedCtx(db, workspaceId, ctx);
  for (const seed of TASK_SEEDS) {
    const companyId = await findCompanyIdByUen(db, workspaceId, seed.uen);
    if (!companyId) throw new Error("Seed bug: company " + seed.uen + " is missing; seed the companies first");
    const pipelineVersionId = await findLatestPublishedVersionId(db, workspaceId, seed.pipeline);
    if (!pipelineVersionId) throw new Error("Seed bug: pipeline " + seed.pipeline + " has no published version");
    const ownerId = await findMemberIdByName(db, workspaceId, seed.owner);
    const taskId = await createSeedTask(db, resolved, { seed, companyId, ownerId, pipelineVersionId });
    await advanceSeedTask(db, resolved, taskId, companyId, seed);
  }
}
