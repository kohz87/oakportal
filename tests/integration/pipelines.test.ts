import "./load-test-env";
import { isProposed } from "@/lib/proposals/is-proposed";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { createPipelineDraft } from "@/server/pipelines/create-pipeline-draft";
import { getPipelinesHealth } from "@/server/pipelines/get-pipelines-health";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import { createTask } from "@/server/tasks/create-task";
import type { Ctx } from "@/lib/ctx/types";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"],
  ["pipelines", "CREATE"],
  ["pipelines", "UPDATE"],
  ["tasks", "READ"],
  ["tasks", "CREATE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

// Creates "Client Onboarding" with a draft version holding two stages. Returns the ids.
async function draftOnboarding(ctx: ReturnType<typeof personCtx>) {
  const created = await newPipeline(ctx, { name: "Client Onboarding", description: "Made-up sample pipeline" });
  const profile = await newStage(ctx, {
    versionId: created.draftVersionId,
    stage: { name: "Company profile", actionType: "COMPANY_PROFILE", actionConfig: { checklistItems: [{ label: "Confirm UEN" }] } },
  });
  const sign = await newStage(ctx, {
    versionId: created.draftVersionId,
    stage: { name: "E-signing", actionType: "ESIGNING" },
  });
  return { pipelineId: created.id, versionId: created.draftVersionId, profileId: profile.id, signId: sign.id };
}


type PipelineRef = { id: string; name: string; description: string | null; draftVersionId: string };
type VersionRef = { id: string; version: number; publishedAt: Date | null };
type DraftRef = { id: string; version: number; pipelineId: string; copiedStages: number };
type StageRef = { id: string; versionId: string; name: string; position: number; actionType: string; icon: string; isRequired: boolean };

// Person calls return the row. Agent calls return a proposal instead (see the agent tests).
const newPipeline = (ctx: Ctx, input: unknown) => createPipeline(ctx, input) as Promise<PipelineRef>;
const newDraft = (ctx: Ctx, input: unknown) => createPipelineDraft(ctx, input) as Promise<DraftRef>;
const publishVersion = (ctx: Ctx, input: unknown) => publishPipelineVersion(ctx, input) as Promise<VersionRef>;
const newStage = (ctx: Ctx, input: unknown) => addPipelineStage(ctx, input) as Promise<StageRef>;

describe("pipelines", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("publishes a draft, then refuses edits to the published version", async () => {
    const { ctx } = await tenant("pipe-publish");
    const draft = await draftOnboarding(ctx);
    const published = await publishVersion(ctx, { versionId: draft.versionId });
    expect(published.version).toBe(1);
    await expect(addPipelineStage(ctx, {
      versionId: draft.versionId,
      stage: { name: "Late stage", actionType: "MANUAL" },
    })).rejects.toBeInstanceOf(ConflictError);
  });

  it("opens a new draft as a copy of the live version, and allows only one draft at a time", async () => {
    const { ctx } = await tenant("pipe-draft");
    const draft = await draftOnboarding(ctx);
    await publishVersion(ctx, { versionId: draft.versionId });
    const next = await newDraft(ctx, { pipelineId: draft.pipelineId });
    expect(next.version).toBe(2);
    expect(next.copiedStages).toBe(2);
    await expect(createPipelineDraft(ctx, { pipelineId: draft.pipelineId })).rejects.toBeInstanceOf(ConflictError);
    const [listed] = (await listPipelines(ctx)).filter((row) => row.id === draft.pipelineId);
    expect(listed?.liveVersion?.version).toBe(1);
    expect(listed?.draftVersionId).toBe(next.id);
  });

  it("rejects a branch that does not go to a later stage", async () => {
    const { ctx } = await tenant("pipe-branch");
    const draft = await draftOnboarding(ctx);
    await expect(updatePipelineStage(ctx, {
      stageId: draft.profileId,
      patch: { actionConfig: { branches: [{ outcomeType: "COMPANY", goToStageId: draft.profileId }] } },
    })).rejects.toBeInstanceOf(ValidationError);
  });

  it("stores agent edits as proposals, not stages", async () => {
    const { ws, ctx } = await tenant("pipe-agent");
    const draft = await draftOnboarding(ctx);
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const proposal = await addPipelineStage(agent, {
      versionId: draft.versionId,
      stage: { name: "Agent stage", actionType: "MANUAL" },
    });
    expect(isProposed(proposal)).toBe(true);
    const row = await db.proposal.findUniqueOrThrow({ where: { id: (proposal as ProposedResult).proposalId } });
    expect(row.status).toBe("PENDING");
    const stages = await db.taskPipelineStage.count({ where: { workspaceId: ws.id, versionId: draft.versionId } });
    expect(stages).toBe(2);
  });

  it("denies creating a pipeline without the pipelines create permission", async () => {
    const { ctx } = await tenant("pipe-denied", [["pipelines", "READ"]]);
    await expect(createPipeline(ctx, { name: "Blocked" })).rejects.toBeInstanceOf(PermissionError);
  });

  it("reports open tasks per stage for a published pipeline", async () => {
    const { ctx } = await tenant("pipe-health");
    const draft = await draftOnboarding(ctx);
    await publishVersion(ctx, { versionId: draft.versionId });
    await createTask(ctx, { title: "Kopi Lane Holdings onboarding", internal: true, pipelineVersionId: draft.versionId });
    const health = (await getPipelinesHealth(ctx, [draft.pipelineId])).get(draft.pipelineId)!;
    expect(health.openTasks).toBe(1);
    expect(health.overdueTasks).toBe(0);
    expect(health.stages.map((stage) => [stage.name, stage.openTasks])).toEqual([
      ["Company profile", 1],
      ["E-signing", 0],
    ]);
  });
});
