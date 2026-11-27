import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBranchesValid } from "./assert-branches-valid";
import { assertStageSettingsReady } from "./assert-stage-settings-ready";
import { requireDraftVersion } from "./require-draft-version";
import { versionIdSchema } from "./schemas";
import { proposePipelineChange } from "./propose-pipeline-change";

// Publishes a draft. From then on the version is immutable; new tasks use it and running tasks keep their copy.
export async function publishPipelineVersion(ctx: Ctx, input: unknown) {
  const { versionId } = parseOrThrow(versionIdSchema, input);
  if (ctx.actor === "agent") {
    return proposePipelineChange(ctx, { op: "publishVersion", versionId }, "Proposed publishing a pipeline version");
  }
  await requirePermission(ctx, "pipelines", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const version = await requireDraftVersion(tx, versionId);
    if (version.stages.length === 0) {
      throw new ValidationError("Add at least one stage before publishing.", { stages: ["No stages."] });
    }
    assertBranchesValid(version.stages);
    await assertStageSettingsReady(ctx, tx, version.stages);
    const published = await tx.taskPipelineVersion.update({
      where: { id: versionId },
      data: { publishedAt: new Date() },
      select: { id: true, version: true, publishedAt: true, pipelineId: true },
    });
    await writeAudit(tx, ctx, {
      action: "PIPELINE_VERSION_PUBLISHED",
      resource: "pipelines",
      resourceId: published.pipelineId,
      summary: "Published version " + published.version,
      after: { versionId, version: published.version, stageCount: version.stages.length },
    });
    return { id: published.id, version: published.version, publishedAt: published.publishedAt };
  });
}
