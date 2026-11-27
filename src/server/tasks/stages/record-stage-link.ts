import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Saves the record a stage started on the stage, with an audit row, in one transaction.
export async function recordStageLink(
  ctx: Ctx,
  input: { taskId: string; stageId: string; linkedRecordId: string; action: string; summary: string },
): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.taskStage.update({ where: { id: input.stageId }, data: { linkedRecordId: input.linkedRecordId } });
    await writeAudit(tx, ctx, {
      action: input.action,
      resource: "tasks",
      resourceId: input.taskId,
      summary: input.summary,
      after: { stageId: input.stageId, linkedRecordId: input.linkedRecordId },
    });
  });
}
