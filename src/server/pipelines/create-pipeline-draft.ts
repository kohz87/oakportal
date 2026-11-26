import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { copyVersionStages } from "./copy-version-stages";
import { pipelineIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Opens a new draft version. It starts as a copy of the latest published version. Only one draft may be open.
export async function createPipelineDraft(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "createDraft", pipelineId }, "Proposed a new draft version");
  }
  await requirePermission(ctx, "pipelines", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const pipeline = await tx.taskPipeline.findFirst({
      where: { id: pipelineId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!pipeline) throw new NotFoundError("Pipeline not found.");
    const openDraft = await tx.taskPipelineVersion.findFirst({
      where: { pipelineId, publishedAt: null },
      select: { id: true },
    });
    if (openDraft) throw new ConflictError("This pipeline already has a draft version.");
    const latestPublished = await tx.taskPipelineVersion.findFirst({
      where: { pipelineId, publishedAt: { not: null } },
      orderBy: { version: "desc" },
      select: { id: true },
    });
    const latestAny = await tx.taskPipelineVersion.findFirst({
      where: { pipelineId },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const draft = await tx.taskPipelineVersion.create({
      data: { workspaceId: ctx.workspaceId, pipelineId, version: (latestAny?.version ?? 0) + 1, publishedAt: null },
      select: { id: true, version: true },
    });
    const copied = latestPublished
      ? await copyVersionStages(tx, ctx.workspaceId, latestPublished.id, draft.id)
      : 0;
    await writeAudit(tx, ctx, {
      action: "PIPELINE_DRAFT_CREATED",
      resource: "pipelines",
      resourceId: pipelineId,
      summary: "Opened draft version " + draft.version + " of " + pipeline.name,
      after: { version: draft.version, copiedStages: copied },
    });
    return { id: draft.id, version: draft.version, pipelineId, copiedStages: copied };
  });
}
