import "./load-test-env";
import { isProposed } from "@/lib/proposals/is-proposed";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { createCompany } from "@/server/companies/create-company";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import { ValidationError, NotFoundError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import { createTask } from "@/server/tasks/create-task";
import { getTask } from "@/server/tasks/get-task";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { listTasks } from "@/server/tasks/list-tasks";
import { pauseTask } from "@/server/tasks/pause-task";
import { resumeTask } from "@/server/tasks/resume-task";
import { cancelTask } from "@/server/tasks/cancel-task";
import { completeTask } from "@/server/tasks/complete-task";
import { tickChecklistItem } from "@/server/tasks/tick-checklist-item";
import { updateTask } from "@/server/tasks/update-task";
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
  ["tasks", "UPDATE"],
  ["companies", "READ"],
  ["companies", "CREATE"],
];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

// Published "Incorporation": Company profile (branches to E-signing on COMPANY), Review, E-signing.
async function publishedIncorporation(ctx: ReturnType<typeof personCtx>) {
  const created = await newPipeline(ctx, { name: "Incorporation" });
  const profile = await newStage(ctx, {
    versionId: created.draftVersionId,
    stage: { name: "Company profile", actionType: "COMPANY_PROFILE", actionConfig: { checklistItems: [{ label: "Confirm UEN" }] } },
  });
  await newStage(ctx, { versionId: created.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
  const sign = await newStage(ctx, { versionId: created.draftVersionId, stage: { name: "E-signing", actionType: "ESIGNING" } });
  await updatePipelineStage(ctx, {
    stageId: profile.id,
    patch: { actionConfig: { checklistItems: [{ label: "Confirm UEN" }], branches: [{ outcomeType: "COMPANY", goToStageId: sign.id }] } },
  });
  const published = await publishVersion(ctx, { versionId: created.draftVersionId });
  return { versionId: published.id, profileId: profile.id, signId: sign.id };
}





type StageRef = { id: string; versionId: string; name: string; position: number; actionType: string; icon: string; isRequired: boolean };
type TaskRef = { id: string; title: string; stageCount: number };

// Person calls return the row. Agent calls return a proposal instead (see the agent tests).
const newPipeline = (ctx: Ctx, input: unknown) => createPipeline(ctx, input) as Promise<{ draftVersionId: string }>;
const publishVersion = (ctx: Ctx, input: unknown) => publishPipelineVersion(ctx, input) as Promise<{ id: string }>;
const newStage = (ctx: Ctx, input: unknown) => addPipelineStage(ctx, input) as Promise<StageRef>;
const newTask = (ctx: Ctx, input: unknown) => createTask(ctx, { internal: true, ...(input as object) }) as Promise<TaskRef>;
const finishStage = (ctx: Ctx, input: unknown) => completeTaskStage(ctx, input) as Promise<{ skippedStageIds: string[]; taskStatus: string }>;
const tick = (ctx: Ctx, input: unknown) => tickChecklistItem(ctx, input) as Promise<{ isCompleted: boolean; completedAt: Date | null }>;

describe("tasks", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("creates an ad hoc task in the hand-started pipeline, which is hidden from pipeline lists", async () => {
    const { ctx } = await tenant("task-adhoc");
    const task = await newTask(ctx, { title: "Call Mei Ling Tan about AGM papers" });
    const got = await getTask(ctx, { taskId: task.id });
    expect(got.task.pipeline?.name).toBe("Ad hoc tasks");
    expect(got.stages).toEqual([]);
    expect(await listPipelines(ctx)).toEqual([]);
  });

  it("starts a task from a published version with its stages and checklist, and refuses a draft", async () => {
    const { ctx } = await tenant("task-start");
    const created = await newPipeline(ctx, { name: "AGM and AR" });
    await expect(createTask(ctx, { title: "Too early", internal: true, pipelineVersionId: created.draftVersionId }))
      .rejects.toBeInstanceOf(ValidationError);
    const profile = await newStage(ctx, {
      versionId: created.draftVersionId,
      stage: { name: "Company profile", actionType: "COMPANY_PROFILE", actionConfig: { checklistItems: [{ label: "Confirm UEN" }] } },
    });
    await newStage(ctx, { versionId: created.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
    await publishVersion(ctx, { versionId: created.draftVersionId });
    const task = await newTask(ctx, { title: "AGM 2026", pipelineVersionId: created.draftVersionId, priority: "HIGH" });
    const got = await getTask(ctx, { taskId: task.id });
    expect(got.stages.map((stage) => stage.name)).toEqual(["Company profile", "Review"]);
    expect(got.stages[0]?.checklistItems.map((item) => item.label)).toEqual(["Confirm UEN"]);
    expect(got.task.priority).toBe("HIGH");
    expect(profile.id).toBeTruthy();
  });

  it("completes a company stage with its company, follows the branch, and skips the stage it passes", async () => {
    const { ctx } = await tenant("task-branch");
    const version = await publishedIncorporation(ctx);
    const company = await createCompany(ctx, { uen: "202699101K", name: "Kopi Lane Holdings" });
    const task = await newTask(ctx, { title: "Incorporate Kopi Lane Holdings", pipelineVersionId: version.versionId, companyId: company.id });
    const before = await getTask(ctx, { taskId: task.id });
    const profileStage = before.stages[0];
    if (!profileStage) throw new Error("expected a first stage");
    await expect(completeTaskStage(ctx, { stageId: profileStage.id })).rejects.toBeInstanceOf(ValidationError);
    const done = await finishStage(ctx, {
      stageId: profileStage.id,
      outcome: { type: "COMPANY", companyId: company.id },
    });
    expect(done.skippedStageIds).toHaveLength(1);
    const after = await getTask(ctx, { taskId: task.id });
    expect(after.stages.map((stage) => stage.status)).toEqual(["COMPLETED", "SKIPPED", "IN_PROGRESS"]);
    expect(after.stages[2]?.startedAt).not.toBeNull();
    expect(after.stages[0]?.outcome?.companyId).toBe(company.id);
    expect(after.task.status).toBe("IN_PROGRESS");
  });

  it("pauses, blocks stage changes while paused, resumes, and refuses to complete with required stages open", async () => {
    const { ctx } = await tenant("task-pause");
    const version = await publishedIncorporation(ctx);
    const task = await newTask(ctx, { title: "Pause me", pipelineVersionId: version.versionId });
    const got = await getTask(ctx, { taskId: task.id });
    const first = got.stages[0];
    if (!first) throw new Error("expected a first stage");
    expect((await pauseTask(ctx, { taskId: task.id })).status).toBe("PAUSED");
    await expect(completeTaskStage(ctx, { stageId: first.id, outcome: { type: "COMPANY", companyId: "none" } }))
      .rejects.toBeInstanceOf(ValidationError);
    expect((await resumeTask(ctx, { taskId: task.id })).status).toBe("NOT_STARTED");
    await expect(completeTask(ctx, { taskId: task.id })).rejects.toBeInstanceOf(ValidationError);
    expect((await cancelTask(ctx, { taskId: task.id, reason: "Client no longer needs it" })).status).toBe("CANCELLED");
  });

  it("ticks a checklist item and records when it was ticked", async () => {
    const { ctx } = await tenant("task-check");
    const version = await publishedIncorporation(ctx);
    const task = await newTask(ctx, { title: "Checklist", pipelineVersionId: version.versionId });
    const first = (await getTask(ctx, { taskId: task.id })).stages[0];
    const item = first?.checklistItems[0];
    if (!item) throw new Error("expected a checklist item");
    const ticked = await tick(ctx, { checklistItemId: item.id, isCompleted: true });
    expect(ticked.isCompleted).toBe(true);
    expect(ticked.completedAt).toBeInstanceOf(Date);
  });

  it("filters by quick filters and counts open tasks for the dock", async () => {
    const { ctx, user } = await tenant("task-filters");
    const other = await makeUser({ name: "Harbourline Logistics Contact" });
    await makeMembership(other.id, ctx.workspaceId, ctx.roleId ?? "");
    await newTask(ctx, { title: "Overdue filing", ownerId: user.id, dueDate: "2020-01-01" });
    await newTask(ctx, { title: "Someone else", ownerId: other.id });
    const overdue = await listTasks(ctx, { quick: "overdue" });
    expect(overdue.rows.map((row) => row.title)).toEqual(["Overdue filing"]);
    const mine = await listTasks(ctx, { quick: "mine" });
    expect(mine.total).toBe(1);
    const counts = await getTaskCounts(ctx);
    expect(counts).toMatchObject({ open: 2, mine: 1, overdue: 1 });
  });

  it("updates details and refuses a company from another workspace", async () => {
    const { ctx } = await tenant("task-update");
    const task = await newTask(ctx, { title: "Draft title" });
    await updateTask(ctx, { taskId: task.id, title: "Final title", dueDate: "2026-12-31", priority: "LOW" });
    const got = await getTask(ctx, { taskId: task.id });
    expect(got.task).toMatchObject({ title: "Final title", priority: "LOW" });
    await expect(updateTask(ctx, { taskId: task.id, companyId: "missing-company" })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("turns an agent task into a proposal", async () => {
    const { ws, ctx } = await tenant("task-agent");
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const result = await createTask(agent, { title: "From Score", internal: true });
    expect(isProposed(result)).toBe(true);
    const row = await db.proposal.findUniqueOrThrow({ where: { id: (result as ProposedResult).proposalId } });
    expect(row.status).toBe("PENDING");
    expect(await db.task.count({ where: { workspaceId: ws.id } })).toBe(0);
  });

  it("starts the next stage when a stage completes, without a branch", async () => {
    const { ctx } = await tenant("task-next");
    const created = await newPipeline(ctx, { name: "Annual filing" });
    await newStage(ctx, { versionId: created.draftVersionId, stage: { name: "Gather papers", actionType: "MANUAL" } });
    await newStage(ctx, { versionId: created.draftVersionId, stage: { name: "File return", actionType: "MANUAL" } });
    await publishVersion(ctx, { versionId: created.draftVersionId });
    const task = await newTask(ctx, { title: "Harbourline Logistics filing", pipelineVersionId: created.draftVersionId });
    const first = (await getTask(ctx, { taskId: task.id })).stages[0];
    if (!first) throw new Error("expected a first stage");
    await finishStage(ctx, { stageId: first.id });
    const after = await getTask(ctx, { taskId: task.id });
    expect(after.stages.map((stage) => stage.status)).toEqual(["COMPLETED", "IN_PROGRESS"]);
    expect(after.stages[1]?.startedAt).not.toBeNull();
    expect(after.task.status).toBe("IN_PROGRESS");
  });

  it("refuses a task owner from another workspace", async () => {
    const { ctx } = await tenant("task-owner");
    const outsider = await makeUser({ name: "Daniel Koh" });
    await expect(createTask(ctx, { title: "Owned elsewhere", internal: true, ownerId: outsider.id })).rejects.toBeInstanceOf(ValidationError);
    const task = await newTask(ctx, { title: "Plain" });
    await expect(updateTask(ctx, { taskId: task.id, ownerId: outsider.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("checks permission before an agent can draft a proposal, and hides tasks of deleted companies", async () => {
    const { ws, ctx } = await tenant("task-perm");
    const bare = await makeRole(ws.id, []);
    const agent = { ...ctx, roleId: bare.id, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    await expect(createTask(agent, { title: "No access", internal: true })).rejects.toThrow();
    expect(await db.proposal.count({ where: { workspaceId: ws.id } })).toBe(0);
    const company = await createCompany(ctx, { uen: "202699102L", name: "Meranti Bio Labs" });
    await newTask(ctx, { title: "Meranti task", companyId: company.id });
    expect((await listTasks(ctx)).total).toBe(1);
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });
    expect((await listTasks(ctx)).total).toBe(0);
  });
});
