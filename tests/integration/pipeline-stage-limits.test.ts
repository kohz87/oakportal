import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { createPipelineDraft } from "@/server/pipelines/create-pipeline-draft";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import { getPipelinesHealth } from "@/server/pipelines/get-pipelines-health";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import { createTask } from "@/server/tasks/create-task";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"], ["pipelines", "CREATE"], ["pipelines", "UPDATE"], ["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"],
];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("stage time limits", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("keeps the limit on the version's stage, copies it to the next draft, and freezes it once published", async () => {
    const { ctx } = await tenant("pipe-limit");
    const created = (await createPipeline(ctx, { name: "Client Onboarding" })) as { id: string; draftVersionId: string };
    const stage = (await addPipelineStage(ctx, {
      versionId: created.draftVersionId,
      stage: { name: "E-signing", actionType: "ESIGNING", limitDays: 7 },
    })) as { id: string; limitDays: number | null };
    expect(stage.limitDays).toBe(7);
    await expect(
      addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Bad", actionType: "MANUAL", limitDays: 0 } }),
    ).rejects.toBeInstanceOf(ValidationError);
    await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
    await expect(updatePipelineStage(ctx, { stageId: stage.id, patch: { limitDays: 1 } })).rejects.toBeInstanceOf(ConflictError);

    const draft = (await createPipelineDraft(ctx, { pipelineId: created.id })) as { id: string };
    const detail = await getPipeline(ctx, { pipelineId: created.id });
    const copied = detail.versions.find((version) => version.id === draft.id)?.stages[0];
    expect(copied?.limitDays).toBe(7);
    await updatePipelineStage(ctx, { stageId: copied!.id, patch: { limitDays: 3 } });
    await updatePipelineStage(ctx, { stageId: copied!.id, patch: { limitDays: null } });
    const after = await getPipeline(ctx, { pipelineId: created.id });
    expect(after.versions.find((version) => !version.isDraft)?.stages[0]?.limitDays).toBe(7);
    expect(after.versions.find((version) => version.isDraft)?.stages[0]?.limitDays).toBeNull();
  });

  it("shows the limit in the health numbers, and flags a stage whose average is over it", async () => {
    const { ctx, ws } = await tenant("pipe-limit-health");
    const created = (await createPipeline(ctx, { name: "Client Onboarding" })) as { id: string; draftVersionId: string };
    await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Company profile", actionType: "MANUAL", limitDays: 2 } });
    await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
    await createTask(ctx, { title: "Onboard Kopi Lane Holdings", internal: true, pipelineVersionId: created.draftVersionId });
    const task = await db.task.findFirstOrThrow({ where: { workspaceId: ws.id } });
    const stage = await db.taskStage.findFirstOrThrow({ where: { taskId: task.id } });
    const started = new Date(Date.now() - 5 * 86_400_000);
    await db.taskStage.update({ where: { id: stage.id }, data: { status: "IN_PROGRESS", startedAt: started } });
    await completeTaskStage(ctx, { stageId: stage.id });
    const health = (await getPipelinesHealth(ctx, [created.id])).get(created.id)!;
    expect(health.stages[0]).toMatchObject({ name: "Company profile", limitDays: 2, overLimit: true });
    expect(health.stages[0]?.averageDays).toBeGreaterThan(4);
  });
});
