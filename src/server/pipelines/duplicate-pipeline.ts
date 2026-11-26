import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { AD_HOC_PIPELINE_NAME } from "./ad-hoc-pipeline-name";
import { copyVersionStages } from "./copy-version-stages";
import { copyPipelineName } from "./copy-pipeline-name";
import { pipelineIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Copies a pipeline as "<name> (copy)": its description and the stages and settings of its latest published version
// (or the latest version when none is published) become draft version 1 of the new pipeline.
export async function duplicatePipeline(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "duplicatePipeline", pipelineId }, "Proposed duplicating a pipeline");
  }
  await requirePermission(ctx, "pipelines", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const source = await tx.taskPipeline.findFirst({
      where: { id: pipelineId, deletedAt: null },
      select: { id: true, name: true, description: true },
    });
    if (!source) throw new NotFoundError("Pipeline not found.");
    if (source.name === AD_HOC_PIPELINE_NAME) throw new ConflictError("The Ad hoc tasks pipeline is built in and cannot be duplicated.");
    const from =
      (await tx.taskPipelineVersion.findFirst({
        where: { pipelineId, publishedAt: { not: null } },
        orderBy: { version: "desc" },
        select: { id: true },
      })) ??
      (await tx.taskPipelineVersion.findFirst({ where: { pipelineId }, orderBy: { version: "desc" }, select: { id: true } }));
    const copy = await tx.taskPipeline.create({
      data: { workspaceId: ctx.workspaceId, name: copyPipelineName(source.name), description: source.description },
      select: { id: true, name: true },
    });
    const draft = await tx.taskPipelineVersion.create({
      data: { workspaceId: ctx.workspaceId, pipelineId: copy.id, version: 1, publishedAt: null },
      select: { id: true },
    });
    const stageCount = from ? await copyVersionStages(tx, ctx.workspaceId, from.id, draft.id) : 0;
    await writeAudit(tx, ctx, {
      action: "PIPELINE_DUPLICATED",
      resource: "pipelines",
      resourceId: copy.id,
      summary: "Duplicated pipeline " + source.name + " as " + copy.name,
      before: { sourcePipelineId: source.id },
      after: { name: copy.name, draftVersion: 1, stageCount },
    });
    return { id: copy.id, name: copy.name, draftVersionId: draft.id };
  });
}
