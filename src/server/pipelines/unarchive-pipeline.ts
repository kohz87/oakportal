import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { PIPELINE_ARCHIVED_REASON } from "./archive-marker";
import { pipelineIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Unarchives a pipeline so it shows in the list and the pickers again.
export async function unarchivePipeline(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "unarchivePipeline", pipelineId }, "Proposed unarchiving a pipeline");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const pipeline = await tx.taskPipeline.findFirst({
      where: { id: pipelineId },
      select: { id: true, name: true, deletedAt: true, deletedReason: true },
    });
    const isArchived = pipeline?.deletedAt != null && pipeline.deletedReason === PIPELINE_ARCHIVED_REASON;
    if (!pipeline || (!isArchived && pipeline.deletedAt !== null)) throw new NotFoundError("Pipeline not found.");
    if (!isArchived) throw new ConflictError("This pipeline is not archived.");
    await tx.taskPipeline.update({
      where: { id: pipelineId },
      data: { deletedAt: null, deletedReason: null },
    });
    await writeAudit(tx, ctx, {
      action: "PIPELINE_UNARCHIVED",
      resource: "pipelines",
      resourceId: pipelineId,
      summary: "Unarchived pipeline " + pipeline.name,
      before: { archived: true },
      after: { archived: false },
    });
    return { id: pipelineId, name: pipeline.name };
  });
}
