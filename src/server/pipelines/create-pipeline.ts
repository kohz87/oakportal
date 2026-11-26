import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createPipelineSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Creates a pipeline with an empty draft version 1. Stages are added to the draft, then it is published.
export async function createPipeline(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createPipelineSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "createPipeline", ...data }, "Proposed pipeline " + data.name);
  }
  await requirePermission(ctx, "pipelines", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const description = data.description ?? null;
    const pipeline = await tx.taskPipeline.create({
      data: { workspaceId: ctx.workspaceId, name: data.name, description },
      select: { id: true, name: true, description: true },
    });
    const draft = await tx.taskPipelineVersion.create({
      data: { workspaceId: ctx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: null },
      select: { id: true, version: true },
    });
    await writeAudit(tx, ctx, {
      action: "PIPELINE_CREATED",
      resource: "pipelines",
      resourceId: pipeline.id,
      summary: "Created pipeline " + pipeline.name,
      after: { name: pipeline.name, draftVersion: 1 },
    });
    return { id: pipeline.id, name: pipeline.name, description: pipeline.description, draftVersionId: draft.id };
  });
}
