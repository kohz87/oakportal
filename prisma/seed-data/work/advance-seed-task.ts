import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { completeTaskStage } from "../../../src/server/tasks/complete-task-stage";
import { pauseTask } from "../../../src/server/tasks/pause-task";
import { pickStagesToComplete } from "./pick-stages-to-complete";
import type { TaskSeed } from "./task-seed-data";

// Works a seeded task to its mockup stage through completeTaskStage, then pauses it when the mockup shows it paused.
// Stages already finished are not completed again, so a second run changes nothing.
export async function advanceSeedTask(db: PrismaClient, ctx: Ctx, taskId: string, companyId: string, seed: TaskSeed): Promise<void> {
  const stages = await db.taskStage.findMany({
    where: { taskId },
    orderBy: { position: "asc" },
    select: { id: true, position: true, status: true, actionType: true },
  });
  const toComplete = new Set(pickStagesToComplete(stages, seed.completedStages));
  for (const stage of stages) {
    if (!toComplete.has(stage.id)) continue;
    const outcome = stage.actionType === "COMPANY_PROFILE" ? { type: "COMPANY" as const, companyId } : undefined;
    await completeTaskStage(ctx, { stageId: stage.id, outcome });
  }
  if (seed.paused) {
    const task = await db.task.findUniqueOrThrow({ where: { id: taskId }, select: { status: true } });
    if (task.status !== "PAUSED") await pauseTask(ctx, { taskId });
  }
}
