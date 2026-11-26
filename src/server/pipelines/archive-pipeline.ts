import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { AD_HOC_PIPELINE_NAME } from "./ad-hoc-pipeline-name";
import { PIPELINE_ARCHIVED_REASON } from "./archive-marker";
import { pipelineIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Archives a pipeline: it leaves the pickers and the list, but its versions stay so existing tasks keep working.
export async function archivePipeline(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "archivePipeline", pipelineId }, "Proposed archiving a pipeline");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const pipeline = await tx.taskPipeline.findFirst({
      where: { id: pipelineId },
      select: { id: true, name: true, deletedAt: true, deletedReason: true },
    });
    const isArchived = pipeline?.deletedAt != null && pipeline.deletedReason === PIPELINE_ARCHIVED_REASON;
    if (!pipeline || (!isArchived && pipeline.deletedAt !== null)) throw new NotFoundError("Pipeline not found.");
    if (isArchived) throw new ConflictError("This pipeline is already archived.");
    if (pipeline.name === AD_HOC_PIPELINE_NAME) throw new ConflictError("The Ad hoc tasks pipeline is built in and cannot be archived.");
    await tx.taskPipeline.update({
      where: { id: pipelineId },
      data: { deletedAt: new Date(), deletedReason: PIPELINE_ARCHIVED_REASON },
    });
    await writeAudit(tx, ctx, {
      action: "PIPELINE_ARCHIVED",
      resource: "pipelines",
      resourceId: pipelineId,
      summary: "Archived pipeline " + pipeline.name,
      before: { archived: false },
      after: { archived: true },
    });
    return { id: pipelineId, name: pipeline.name };
  });
}
