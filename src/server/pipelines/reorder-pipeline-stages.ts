import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBranchesValid } from "./assert-branches-valid";
import { reindexStagePositions } from "./reindex-stage-positions";
import { requireDraftVersion } from "./require-draft-version";
import { reorderStagesSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Sets the order of a draft's stages. The list must name every stage of the version exactly once.
export async function reorderPipelineStages(ctx: Ctx, input: unknown) {
  const { versionId, stageIds } = parseOrThrow(reorderStagesSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "reorderStages", versionId, stageIds }, "Proposed a new stage order");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const version = await requireDraftVersion(tx, versionId);
    const known = new Set(version.stages.map((stage) => stage.id));
    const unique = new Set(stageIds);
    if (stageIds.length !== known.size || unique.size !== stageIds.length || stageIds.some((id) => !known.has(id))) {
      throw new ValidationError("The new order must list every stage of this version once.", {
        stageIds: ["Stage list does not match the version."],
      });
    }
    await reindexStagePositions(tx, stageIds);
    const byId = new Map(version.stages.map((stage) => [stage.id, stage]));
    const reordered = stageIds.flatMap((id, index) => {
      const stage = byId.get(id);
      return stage ? [{ ...stage, position: index + 1 }] : [];
    });
    assertBranchesValid(reordered);
    await writeAudit(tx, ctx, {
      action: "PIPELINE_STAGES_REORDERED",
      resource: "pipelines",
      resourceId: versionId,
      summary: "Reordered the stages of a draft",
      after: { stageIds },
    });
    return { versionId, stageIds };
  });
}
