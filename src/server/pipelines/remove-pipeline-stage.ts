import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { jsonObject } from "./json-object";
import { readStoredConfig } from "./read-stored-config";
import { reindexStagePositions } from "./reindex-stage-positions";
import { requireDraftStage } from "./require-draft-stage";
import { stageIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Removes a stage from a draft, drops branches that pointed at it, and closes the gap in positions.
export async function removePipelineStage(ctx: Ctx, input: unknown) {
  const { stageId } = parseOrThrow(stageIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "removeStage", stageId }, "Proposed removing a stage");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { stage, version } = await requireDraftStage(tx, stageId);
    await tx.taskPipelineStage.delete({ where: { id: stageId } });
    const remaining = version.stages.filter((row) => row.id !== stageId);
    for (const row of remaining) {
      const config = readStoredConfig(row.actionConfig);
      const kept = config.branches.filter((branch) => branch.goToStageId !== stageId);
      if (kept.length !== config.branches.length) {
        await tx.taskPipelineStage.update({
          where: { id: row.id },
          data: { actionConfig: jsonObject({ ...config, branches: kept }) },
        });
      }
    }
    await reindexStagePositions(tx, remaining.map((row) => row.id));
    await writeAudit(tx, ctx, {
      action: "PIPELINE_STAGE_REMOVED",
      resource: "pipelines",
      resourceId: version.id,
      summary: "Removed stage " + stage.name + " from a draft",
      before: { stageId, position: stage.position },
    });
    return { id: stageId, removed: true };
  });
}
