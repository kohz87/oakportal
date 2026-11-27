import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBranchesValid } from "./assert-branches-valid";
import { DEFAULT_STAGE_ICON, parseStageActionConfig } from "./stage-action-config";
import { readStoredConfig } from "./read-stored-config";
import { jsonObject } from "./json-object";
import { requireDraftStage } from "./require-draft-stage";
import { updateStageSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Changes one stage of a draft. Changing the action type resets settings unless new ones are given.
export async function updatePipelineStage(ctx: Ctx, input: unknown) {
  const { stageId, patch } = parseOrThrow(updateStageSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "updateStage", stageId, patch }, "Proposed a change to a stage");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { stage, version } = await requireDraftStage(tx, stageId);
    const actionType = patch.actionType ?? stage.actionType;
    const typeChanged = actionType !== stage.actionType;
    const config = patch.actionConfig !== undefined || typeChanged
      ? parseStageActionConfig(actionType, patch.actionConfig ?? {})
      : readStoredConfig(stage.actionConfig);
    const data: Prisma.TaskPipelineStageUncheckedUpdateInput = {
      actionType,
      actionConfig: jsonObject(config),
      icon: patch.icon ?? (typeChanged ? DEFAULT_STAGE_ICON[actionType] : stage.icon),
    };
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.isRequired !== undefined) data.isRequired = patch.isRequired;
    if (patch.limitDays !== undefined) data.limitDays = patch.limitDays;
    const updated = await tx.taskPipelineStage.update({
      where: { id: stageId },
      data,
      select: { id: true, name: true, position: true, actionType: true, icon: true, isRequired: true, limitDays: true, actionConfig: true },
    });
    assertBranchesValid(version.stages.map((s) => (s.id === stageId ? { ...updated } : { ...s })));
    await writeAudit(tx, ctx, {
      action: "PIPELINE_STAGE_UPDATED",
      resource: "pipelines",
      resourceId: version.id,
      summary: "Updated stage " + updated.name + " in a draft",
      after: { stageId, actionType: updated.actionType, limitDays: updated.limitDays },
    });
    return { id: updated.id, versionId: version.id, name: updated.name, position: updated.position, actionType: updated.actionType, icon: updated.icon, isRequired: updated.isRequired, limitDays: updated.limitDays };
  });
}
