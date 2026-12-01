import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { cancelTask } from "@/server/tasks/cancel-task";
import { countTasksByPipeline } from "@/server/tasks/count-tasks-by-pipeline";
import { createTask } from "@/server/tasks/create-task";
import { listTasks } from "@/server/tasks/list-tasks";
import type { Ctx } from "@/lib/ctx/types";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"], ["pipelines", "CREATE"], ["pipelines", "UPDATE"], ["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"],
];

async function publishedPipeline(ctx: Ctx, name: string) {
  const created = (await createPipeline(ctx, { name })) as { draftVersionId: string };
  await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
  await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
  return created.draftVersionId;
}

describe("task board pipelines", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("counts every matching task per pipeline and lists one pipeline whatever page it sits on", async () => {
    const ws = await makeWorkspace("task-board-pipes");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const annual = await publishedPipeline(ctx, "Annual compliance");
    const onboarding = await publishedPipeline(ctx, "Client Onboarding");
    for (let i = 1; i <= 3; i += 1) await createTask(ctx, { title: "Harbourline Logistics AR " + i, internal: true, pipelineVersionId: annual });
    const cancelled = (await createTask(ctx, { title: "Kopi Lane Holdings AR", internal: true, pipelineVersionId: annual })) as { id: string };
    await cancelTask(ctx, { taskId: cancelled.id, reason: "Client moved to another firm" });
    await createTask(ctx, { title: "Kopi Lane Holdings onboarding", internal: true, pipelineVersionId: onboarding });

    const counts = await countTasksByPipeline(ctx, {});
    expect(counts.map((c) => [c.name, c.open, c.total])).toEqual([["Annual compliance", 3, 4], ["Client Onboarding", 1, 1]]);

    const onboardingId = counts[1]?.pipelineId;
    const page = await listTasks(ctx, { pipelineId: onboardingId, limit: 2 });
    expect(page.rows.map((row) => row.title)).toEqual(["Kopi Lane Holdings onboarding"]);
    expect(page.total).toBe(1);
    const filtered = await countTasksByPipeline(ctx, { search: "onboarding" });
    expect(filtered.map((c) => c.name)).toEqual(["Client Onboarding"]);
  });
});
