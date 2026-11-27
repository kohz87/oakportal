import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBranchesValid } from "./assert-branches-valid";
import { DEFAULT_STAGE_ICON, parseStageActionConfig } from "./stage-action-config";
import { jsonObject } from "./json-object";
import { requireDraftVersion } from "./require-draft-version";
import { addStageSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Appends a stage to a draft version. Positions are 1..n in the order stages were added.
export async function addPipelineStage(ctx: Ctx, input: unknown) {
  const { versionId, stage } = parseOrThrow(addStageSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "addStage", versionId, stage }, "Proposed stage " + stage.name);
  }
  await requirePermission(ctx, "pipelines", "update");
  const config = parseStageActionConfig(stage.actionType, stage.actionConfig);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const version = await requireDraftVersion(tx, versionId);
    const position = version.stages.reduce((max, row) => Math.max(max, row.position), 0) + 1;
    const icon = stage.icon ?? DEFAULT_STAGE_ICON[stage.actionType];
    const isRequired = stage.isRequired ?? true;
    const row = await tx.taskPipelineStage.create({
      data: {
        workspaceId: ctx.workspaceId,
        versionId,
        name: stage.name,
        description: stage.description ?? null,
        position,
        actionType: stage.actionType,
        icon,
        isRequired,
        limitDays: stage.limitDays ?? null,
        actionConfig: jsonObject(config) as Prisma.InputJsonObject,
      },
      select: { id: true, name: true, position: true, actionType: true, actionConfig: true, limitDays: true },
    });
    assertBranchesValid([...version.stages.map((s) => ({ ...s, id: s.id })), { ...row, id: row.id, actionType: row.actionType }]);
    await writeAudit(tx, ctx, {
      action: "PIPELINE_STAGE_ADDED",
      resource: "pipelines",
      resourceId: versionId,
      summary: "Added stage " + row.name + " to a draft",
      after: { stageId: row.id, position: row.position, actionType: row.actionType },
    });
    return { id: row.id, versionId, name: row.name, position: row.position, actionType: row.actionType, icon, isRequired, limitDays: row.limitDays };
  });
}
