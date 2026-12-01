// @vitest-environment node
import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import { PermissionError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { listBoardStages } from "@/server/tasks/list-board-stages";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

async function personWith(workspaceId: string, grants: [string, "READ"][]) {
  const role = await makeRole(workspaceId, grants);
  const user = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, workspaceId, role.id);
  return personCtx(user.id, workspaceId, role.id);
}

describe("listBoardStages", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("returns the position and name of each stage of the live version, in order, to a person who can only read tasks", async () => {
    const env = await makeStageWorkspace("board-stages");
    const created = (await createPipeline(env.ctx, { name: "Client Onboarding" })) as { id: string; draftVersionId: string };
    await addPipelineStage(env.ctx, { versionId: created.draftVersionId, stage: { name: "Company Profile", actionType: "MANUAL" } });
    await addPipelineStage(env.ctx, { versionId: created.draftVersionId, stage: { name: "E-signing", actionType: "MANUAL" } });
    await publishPipelineVersion(env.ctx, { versionId: created.draftVersionId });
    const reader = await personWith(env.ws.id, [["tasks", "READ"]]);
    const stages = await listBoardStages(reader, { pipelineId: created.id });
    expect(stages.map((stage) => stage.name)).toEqual(["Company Profile", "E-signing"]);
    expect(stages.every((stage) => Object.keys(stage).sort().join() === "name,position")).toBe(true);
    expect(stages[0]!.position).toBeLessThan(stages[1]!.position);
  });

  it("returns nothing for a pipeline that has no published version, and refuses a person who cannot read tasks", async () => {
    const env = await makeStageWorkspace("board-stages-none");
    const draft = (await createPipeline(env.ctx, { name: "Draft only" })) as { id: string };
    expect(await listBoardStages(env.ctx, { pipelineId: draft.id })).toEqual([]);
    const nobody = await personWith(env.ws.id, [["pipelines", "READ"]]);
    await expect(listBoardStages(nobody, { pipelineId: draft.id })).rejects.toThrow(PermissionError);
  });
});
