import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { getPipelineHealth } from "@/server/pipelines/get-pipeline-health";
import { getPipelinesHealth } from "@/server/pipelines/get-pipelines-health";
import { listLiveStages } from "@/server/pipelines/list-live-stages";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { createTask } from "@/server/tasks/create-task";
import { countQueries } from "./helpers/count-queries";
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

async function livePipeline(ctx: ReturnType<typeof personCtx>, name: string, stages: number, withTask: boolean) {
  const created = (await createPipeline(ctx, { name })) as { id: string; draftVersionId: string };
  for (let i = 0; i < stages; i++) {
    await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Step " + (i + 1), actionType: "MANUAL", limitDays: i + 2 } });
  }
  await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
  if (withTask) await createTask(ctx, { title: "Work on " + name, internal: true, pipelineVersionId: created.draftVersionId });
  return created;
}

describe("pipeline health for many pipelines", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("gives each pipeline the same numbers as asking for it alone", async () => {
    const { ctx } = await tenant("pipe-health-many");
    const a = await livePipeline(ctx, "Onboarding", 3, true);
    const b = await livePipeline(ctx, "Year end", 2, true);
    const c = await livePipeline(ctx, "Empty", 1, false);
    const draftOnly = (await createPipeline(ctx, { name: "Draft only" })) as { id: string };
    const many = await getPipelinesHealth(ctx, [a.id, b.id, c.id, draftOnly.id]);
    for (const pipeline of [a, b, c, draftOnly]) {
      expect(many.get(pipeline.id)).toEqual(await getPipelineHealth(ctx, { pipelineId: pipeline.id }));
    }
    expect(many.get(a.id)?.openTasks).toBe(1);
    expect(many.get(a.id)?.stages.map((stage) => stage.name)).toEqual(["Step 1", "Step 2", "Step 3"]);
    expect(many.get(b.id)?.stages).toHaveLength(2);
  });

  it("refuses an id that is not a pipeline of the workspace", async () => {
    const { ctx } = await tenant("pipe-health-missing");
    const other = await tenant("pipe-health-other");
    const foreign = await livePipeline(other.ctx, "Other firm", 1, false);
    await expect(getPipelinesHealth(ctx, [foreign.id])).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lists the live stages of several versions in stage order, in one query", async () => {
    const { ctx, ws } = await tenant("pipe-live-stages");
    const a = await livePipeline(ctx, "Onboarding", 3, false);
    const b = await livePipeline(ctx, "Year end", 2, false);
    const versions = await db.taskPipelineVersion.findMany({ where: { workspaceId: ws.id, pipelineId: { in: [a.id, b.id] } } });
    const { result, queries } = await countQueries(() => listLiveStages(ctx, versions.map((version) => version.id)));
    expect(result.get(a.draftVersionId)?.map((stage) => stage.name)).toEqual(["Step 1", "Step 2", "Step 3"]);
    expect(result.get(b.draftVersionId)?.map((stage) => stage.name)).toEqual(["Step 1", "Step 2"]);
    expect(queries).toBeLessThanOrEqual(4);
  });

  it("keeps the query count of the pipelines page flat as pipelines are added", async () => {
    const { ctx } = await tenant("pipe-health-queries");
    const ids: string[] = [];
    for (let i = 0; i < 2; i++) ids.push((await livePipeline(ctx, "Pipeline " + i, 2, true)).id);
    const few = await countQueries(() => getPipelinesHealth(ctx, ids));
    for (let i = 2; i < 8; i++) ids.push((await livePipeline(ctx, "Pipeline " + i, 2, true)).id);
    const many = await countQueries(() => getPipelinesHealth(ctx, ids));
    // Six more pipelines may add one stage-name query each, never the seven or so queries each cost before.
    expect(many.queries - few.queries).toBeLessThanOrEqual(6);
    expect(many.queries).toBeLessThanOrEqual(8 + 20);
  });
});
