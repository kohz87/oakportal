import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { runStartTaskStep } from "@/server/automations/actions/tasks/run-start-task-step";
import { createTaskOnce } from "@/server/automations/actions/tasks/create-task-once";
import { problemsForStartTask } from "@/server/automations/problems-for-start-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRecordCompany } from "./helpers/make-record-company";

// "Start a task": one task per step even after a crash, its title from the response, and the enable checks for the pipeline. Made-up data only.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label, [...AUTOMATION_GRANTS, ["tasks", "READ"], ["pipelines", "READ"]]);
  workspaces.push(fx.workspaceId);
  return fx;
}

// A pipeline with one published version (the version a task starts from).
async function publishedPipeline(workspaceId: string, name: string) {
  const pipeline = await db.taskPipeline.create({ data: { workspaceId, name } });
  await db.taskPipelineVersion.create({ data: { workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
  return pipeline;
}

describe("start a task", () => {
  it("starts one task with a title from the response, and a crash-retry finds it", async () => {
    const fx = await setup("task-retry");
    const pipeline = await publishedPipeline(fx.workspaceId, "ZZ UX TEST Onboarding");
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "START_TASK",
      config: { pipelineId: pipeline.id, titleTemplate: "{{answer.client_name}}", priority: "MEDIUM" },
    });

    const first = await runStartTaskStep(step.adapterInput);
    // The runner crashed before it recorded the step, so it runs the step again.
    const second = await runStartTaskStep(step.adapterInput);

    expect(first.outputKind).toBe("task");
    expect(first.outputRef).toBe(idForEffect(step.effectKey, "task"));
    expect(second).toEqual(first);
    expect(await db.task.count({ where: { workspaceId: fx.workspaceId, id: first.outputRef } })).toBe(1);
    expect((await db.task.findFirstOrThrow({ where: { id: first.outputRef } })).title).toBe("ZZ UX TEST Client");
  });

  it("creating the same task twice makes one task (the second reads it back)", async () => {
    const fx = await setup("task-twice");
    const pipeline = await publishedPipeline(fx.workspaceId, "ZZ UX TEST Twice Pipeline");
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "START_TASK",
      config: { pipelineId: pipeline.id, titleTemplate: "", priority: "MEDIUM" },
    });
    const taskId = idForEffect(step.effectKey, "task");
    const input = { taskId, claim: step.adapterInput.claim, automationRunId: step.runId, data: { title: "ZZ UX TEST Once", pipelineVersionId: (await db.taskPipelineVersion.findFirstOrThrow({ where: { pipelineId: pipeline.id } })).id, companyId: fx.staff.company.id, ownerId: fx.staff.userId, priority: "MEDIUM", dueDate: null } };

    expect(await createTaskOnce(step.adapterInput.ctx, input)).toBe(taskId);
    expect(await createTaskOnce(step.adapterInput.ctx, input)).toBe(taskId);
    expect(await db.task.count({ where: { id: taskId } })).toBe(1);
  });

  it("refuses a pipeline with no published version, and clears once it is published", async () => {
    const fx = await setup("task-enable");
    const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Draft Pipeline" } });
    const version = await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: null } });
    const config = { pipelineId: pipeline.id, titleTemplate: "", priority: "MEDIUM" };

    expect((await problemsForStartTask(fx.staff.ctx, config)).join(" ")).toContain("no published version");

    await db.taskPipelineVersion.update({ where: { id: version.id }, data: { publishedAt: new Date() } });
    expect(await problemsForStartTask(fx.staff.ctx, config)).toEqual([]);
  });

  it("waits for a company when the chosen one has been deleted, instead of making an internal task", async () => {
    const fx = await setup("task-gone-company");
    const pipeline = await publishedPipeline(fx.workspaceId, "ZZ UX TEST Gone Pipeline");
    const response = await fx.addResponse({ answers: {}, companyId: null });
    const chosen = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Deleted Co");
    await db.company.update({ where: { id: chosen.id }, data: { deletedAt: new Date() } });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "START_TASK",
      config: { pipelineId: pipeline.id, titleTemplate: "", priority: "MEDIUM", chosenCompanyId: chosen.id },
    });

    await expect(runStartTaskStep(step.adapterInput)).rejects.toThrow("no longer available");
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: step.stepId } })).needsInput).toBe("company");
    expect(await db.task.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });

  it("refuses a title that names something it does not know", async () => {
    const fx = await setup("task-title");
    const pipeline = await publishedPipeline(fx.workspaceId, "ZZ UX TEST Title Pipeline");
    const problems = await problemsForStartTask(fx.staff.ctx, { pipelineId: pipeline.id, titleTemplate: "{{form.secret}}", priority: "MEDIUM" });
    expect(problems.join(" ")).toContain("form.secret");
  });
});
