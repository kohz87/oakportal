import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { getJob } from "@/lib/jobs/registry";
import { registerCoreJobs } from "@/lib/jobs/register-core-jobs";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import { advanceWaitUntilStages } from "@/server/tasks/stages/advance-wait-until-stages";
import { confirmAgentStageReport } from "@/server/tasks/stages/confirm-agent-stage-report";
import { handStageToScore } from "@/server/tasks/stages/hand-stage-to-score";
import { recordAgentStageReport } from "@/server/tasks/stages/record-agent-stage-report";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import type { StageWorkspace } from "./helpers/stage-workspace-type";

const fetchMock = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("@/lib/score/create-pinned-fetch", () => ({ createPinnedFetch: () => fetchMock, PINNED_RESPONSE_LIMIT_BYTES: 64 * 1024 }));

const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
let env: StageWorkspace;
const stageStatus = async (stageId: string) => (await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).status;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  env = await makeStageWorkspace("stage-wait-agent");
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
});

beforeEach(() => fetchMock.mockReset());

describe("Wait until a date stage", () => {
  const today = () => singaporeDayKey(new Date());

  it("completes on its date and not before, and a second run does nothing new", async () => {
    const due = await startStageTask(env, { name: "Cooling-off", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date: today() } });
    const later = await startStageTask(env, { name: "Cooling-off", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date: shiftDayKey(today(), 3) } });
    await advanceWaitUntilStages(env.ws.id, new Date());
    expect(await stageStatus(due.stageId)).toBe("COMPLETED");
    expect(await stageStatus(later.stageId)).not.toBe("COMPLETED");
    expect(await advanceWaitUntilStages(env.ws.id, new Date())).toBe(0);
    await advanceWaitUntilStages(env.ws.id, new Date(Date.now() + 3 * 86_400_000));
    expect(await stageStatus(later.stageId)).toBe("COMPLETED");
  });

  it("can wait for the task's due date plus an offset", async () => {
    const task = await startStageTask(env, { name: "Wait for deadline", actionType: "WAIT_UNTIL", actionConfig: { mode: "DUE_DATE", offsetDays: -2 } }, { dueDate: shiftDayKey(today(), 2) });
    await advanceWaitUntilStages(env.ws.id, new Date());
    expect(await stageStatus(task.stageId)).toBe("COMPLETED");
    const far = await startStageTask(env, { name: "Wait for deadline", actionType: "WAIT_UNTIL", actionConfig: { mode: "DUE_DATE", offsetDays: 0 } }, { dueDate: shiftDayKey(today(), 10) });
    await advanceWaitUntilStages(env.ws.id, new Date());
    expect(await stageStatus(far.stageId)).not.toBe("COMPLETED");
  });

  it("leaves a paused task alone", async () => {
    const task = await startStageTask(env, { name: "Cooling-off", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date: today() } });
    await db.task.update({ where: { id: task.taskId }, data: { status: "PAUSED" } });
    await advanceWaitUntilStages(env.ws.id, new Date());
    expect(await stageStatus(task.stageId)).not.toBe("COMPLETED");
  });

  it("refuses impossible dates when a stage is configured", async () => {
    const pipeline = (await createPipeline(env.ctx, { name: "Bad dates" })) as { draftVersionId: string };
    for (const date of ["2026-13-45", "2026-02-30"]) {
      await expect(
        addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Wait", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date } } }),
      ).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(
      addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Wait", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date: "2030-02-28" } } }),
    ).resolves.toBeDefined();
  });

  it("is registered as a job", () => {
    registerCoreJobs();
    expect(getJob("task-stages-advance")).toBeDefined();
  });
});

describe("Agent step stage", () => {
  async function enableTrigger() {
    await saveScoreTrigger(env.ctx, { kind: "PIPELINE_STEP", triggerUrl: "http://127.0.0.1:8740/hooks/step", secret: SECRET, enabled: true });
  }

  it("hands the task to Score with the PIPELINE_STEP trigger, once, and completes when Score reports DONE", async () => {
    await enableTrigger();
    const { taskId, stageId } = await startStageTask(env, { name: "Draft the cover letter", actionType: "AGENT_STEP", actionConfig: { instruction: "Draft it" } });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_42"}', { status: 200 }));
    const handed = await handStageToScore(env.ctx, { stageId });
    expect(handed.jobId).toBe("job_42");
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).linkedRecordId).toBe("job_42");
    expect(await db.scoreJobLink.count({ where: { workspaceId: env.ws.id, kind: "PIPELINE_STEP", resourceId: taskId } })).toBe(1);
    await expect(handStageToScore(env.ctx, { stageId })).rejects.toBeInstanceOf(ConflictError);

    const score = { ...env.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const report = (outcome: string) => recordAgentStageReport(score, { taskId, outcome, summary: "Cover letter drafted for Kopi Lane Holdings" });
    expect(await report("PROGRESS")).toBe(false);
    expect(await report("BLOCKED")).toBe(false);
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).decidedAt).toBeNull();
    // A DONE report is recorded on the stage and does not complete it.
    expect(await report("DONE")).toBe(true);
    const reported = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(reported.status).not.toBe("COMPLETED");
    expect(reported.decidedByName).toBe("Score");
    expect(reported.decisionNote).toBe("Cover letter drafted for Kopi Lane Holdings");
    // An agent cannot confirm its own report; a person confirms and the stage completes, audited.
    const reportedAt = reported.decidedAt!.toISOString();
    await expect(confirmAgentStageReport(score, { stageId, reportedAt })).rejects.toBeInstanceOf(PermissionError);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
    // A person who was shown an older report cannot confirm a newer one they never saw.
    await expect(confirmAgentStageReport(env.ctx, { stageId, reportedAt: new Date(reported.decidedAt!.getTime() - 60_000).toISOString() })).rejects.toBeInstanceOf(ConflictError);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
    await confirmAgentStageReport(env.ctx, { stageId, reportedAt });
    expect(await stageStatus(stageId)).toBe("COMPLETED");
    expect(await db.auditLog.count({ where: { workspaceId: env.ws.id, action: "TASK_STAGE_AGENT_REPORT_CONFIRMED", resourceId: taskId } })).toBe(1);
    expect(await report("DONE")).toBe(false);
    await expect(confirmAgentStageReport(env.ctx, { stageId, reportedAt })).rejects.toBeInstanceOf(ConflictError);
  });

  it("records no report on an Agent step that was never handed to Score", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "Draft", actionType: "AGENT_STEP" });
    const score = { ...env.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    expect(await recordAgentStageReport(score, { taskId, outcome: "DONE", summary: "Stray report" })).toBe(false);
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).decidedAt).toBeNull();
  });

  it("sends what Score should do in the trigger body", async () => {
    await enableTrigger();
    const { stageId } = await startStageTask(env, { name: "Draft the notice", actionType: "AGENT_STEP", actionConfig: { instruction: "Draft the AGM notice for Kopi Lane Holdings" } });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_77"}', { status: 200 }));
    await handStageToScore(env.ctx, { stageId });
    const sent = String((fetchMock.mock.calls[0]?.[1] as { body?: unknown } | undefined)?.body ?? "");
    expect(sent).toContain("What Score should do");
    expect(sent).toContain("Draft the AGM notice for Kopi Lane Holdings");
  });

  it("refuses to confirm an Agent step that has not reported done", async () => {
    const { stageId } = await startStageTask(env, { name: "Draft", actionType: "AGENT_STEP" });
    await expect(confirmAgentStageReport(env.ctx, { stageId, reportedAt: new Date().toISOString() })).rejects.toBeInstanceOf(ConflictError);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
  });

  it("does not complete another kind of stage from a report", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "Collect notes", actionType: "MANUAL" });
    const score = { ...env.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    expect(await recordAgentStageReport(score, { taskId, outcome: "DONE", summary: "Done" })).toBe(false);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
  });

  it("is refused when the trigger is off, for an agent, and can still be completed by hand", async () => {
    const { stageId } = await startStageTask(env, { name: "Draft", actionType: "AGENT_STEP" });
    await db.scoreTrigger.updateMany({ where: { workspaceId: env.ws.id, kind: "PIPELINE_STEP" }, data: { enabled: false } });
    await expect(handStageToScore(env.ctx, { stageId })).rejects.toBeInstanceOf(Error);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(handStageToScore({ ...env.ctx, actor: "agent", channel: "score" }, { stageId })).rejects.toBeInstanceOf(PermissionError);
    await completeTaskStage(env.ctx, { stageId });
    expect(await stageStatus(stageId)).toBe("COMPLETED");
  });

  it("still turns an agent's direct completion into a proposal", async () => {
    const { stageId } = await startStageTask(env, { name: "Draft", actionType: "AGENT_STEP" });
    const result = await completeTaskStage({ ...env.ctx, actor: "agent", channel: "score", actorName: "Score" }, { stageId });
    expect("proposalId" in result).toBe(true);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
  });
});

describe("Publishing and the builder", () => {
  it("takes all ten stage types as bare chips in a draft", async () => {
    const pipeline = (await createPipeline(env.ctx, { name: "All ten" })) as { draftVersionId: string };
    const types = ["MANUAL", "COMPANY_PROFILE", "FORM_REQUEST", "DOCUMENT_REQUEST", "APPROVAL", "DOCUMENT_GENERATION", "ESIGNING", "CREATE_SERVICE", "WAIT_UNTIL", "AGENT_STEP"];
    for (const actionType of types) await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: actionType, actionType } });
    expect(await db.taskPipelineStage.count({ where: { versionId: pipeline.draftVersionId } })).toBe(10);
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toMatchObject({
      fieldErrors: { stages: expect.arrayContaining([expect.stringContaining("FORM_REQUEST: choose a form."), expect.stringContaining("APPROVAL: choose an approver"), expect.stringContaining("WAIT_UNTIL: choose the date")]) },
    });
  });

  it("checks that the form and approver named in a stage exist in the workspace", async () => {
    const pipeline = (await createPipeline(env.ctx, { name: "Unknown ids" })) as { draftVersionId: string };
    const form = (await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Form", actionType: "FORM_REQUEST", actionConfig: { formId: "no-such-form" } } })) as { id: string };
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toBeInstanceOf(ValidationError);
    await updatePipelineStage(env.ctx, { stageId: form.id, patch: { actionType: "APPROVAL", actionConfig: { approverUserId: "nobody" } } });
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toBeInstanceOf(ValidationError);
    await updatePipelineStage(env.ctx, { stageId: form.id, patch: { actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } } });
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).resolves.toBeDefined();
  });

  it("keeps a published version immutable", async () => {
    const task = await startStageTask(env, { name: "Cooling-off", actionType: "WAIT_UNTIL", actionConfig: { mode: "DATE", date: "2030-01-01" } });
    const stage = await db.taskPipelineStage.findFirstOrThrow({ where: { versionId: task.versionId, position: 1 } });
    await expect(updatePipelineStage(env.ctx, { stageId: stage.id, patch: { name: "Changed" } })).rejects.toBeInstanceOf(ConflictError);
    await expect(updatePipelineStage(env.ctx, { stageId: "missing", patch: { name: "x" } })).rejects.toBeInstanceOf(NotFoundError);
  });
});
