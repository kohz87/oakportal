import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ConflictError, ValidationError } from "@/lib/errors";
import { archiveAutomation } from "@/server/automations/archive-automation";
import { dismissStepRun } from "@/server/automations/dismiss-step-run";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

// Retry, dismiss, and what the runner does with a step after its automation is archived. The AI is mocked; the reply is a valid review.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const REVIEW_REPLY = JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing to follow up", tags: [], sections: [] });
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
beforeEach(() => {
  ai.complete.mockReset();
  ai.complete.mockResolvedValue({ text: REVIEW_REPLY, model: "zz/model" });
});

// One pass of the runner over the workspace, reading the clock a little ahead so steps due now are taken.
function runPass(workspaceId: string) {
  return runWorkspaceAutomations(makeSystemCtx(workspaceId, "ZZ UX TEST runner", []), new Date(Date.now() + 1000));
}

describe("retry a step that needs attention", () => {
  it("puts it back in the queue, and the next run of the runner takes it and finishes the run", async () => {
    const fx = await makeBuilderFixture("au-step-retry");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION", lastError: "The AI reply could not be read." }],
    });
    await retryStepRun(fx.staff.ctx, { stepRunId: made.stepIds[0] });
    const step = await db.automationStepRun.findFirstOrThrow({ where: { id: made.stepIds[0] } });
    expect(step).toMatchObject({ status: "PENDING", attempts: 0, claimToken: null, lastError: null });
    expect((await db.automationRun.findFirstOrThrow({ where: { id: made.runId } })).status).toBe("RUNNING");
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_STEP_RETRIED", resourceId: made.runId } })).toBe(1);

    await runPass(fx.workspaceId);
    expect(ai.complete).toHaveBeenCalledTimes(1);
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: made.stepIds[0] } })).status).toBe("SUCCEEDED");
    expect((await db.automationRun.findFirstOrThrow({ where: { id: made.runId } })).status).toBe("SUCCEEDED");
  });

  it("refuses a step that is not waiting for attention, an archived automation, and a person without approve permission", async () => {
    const fx = await makeBuilderFixture("au-step-retry-refuse");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const pending = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "RUNNING",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "PENDING" }],
    });
    await expect(retryStepRun(fx.staff.ctx, { stepRunId: pending.stepIds[0] })).rejects.toThrow("Only a step that needs attention can be retried.");

    const stuck = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
    });
    await db.automation.update({ where: { id: stuck.automationId }, data: { status: "ARCHIVED", deletedAt: new Date() } });
    await expect(retryStepRun(fx.staff.ctx, { stepRunId: stuck.stepIds[0] })).rejects.toThrow(ConflictError);

    const reader = await addMember(fx.workspaceId, [["automations", "READ"], ["forms", "READ"]]);
    const again = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
    });
    await expect(retryStepRun(reader.ctx, { stepRunId: again.stepIds[0] })).rejects.toThrow("You do not have permission");
  });
});

describe("dismiss a step that needs attention", () => {
  it("dismisses it and the later steps with a note, closes the run, and the runner then runs nothing for it", async () => {
    const fx = await makeBuilderFixture("au-step-dismiss");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [
        { position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION", lastError: "The AI could not be reached." },
        { position: 1, actionType: "AI_REVIEW", status: "PENDING" },
      ],
    });
    await dismissStepRun(fx.staff.ctx, { stepRunId: made.stepIds[0], note: "ZZ UX TEST handled by phone" });
    const [first, second] = await Promise.all(made.stepIds.map((id) => db.automationStepRun.findFirstOrThrow({ where: { id } })));
    expect(first).toMatchObject({ status: "DISMISSED", resolutionNote: "ZZ UX TEST handled by phone", resolvedById: fx.staff.userId });
    expect(second!.status).toBe("DISMISSED");
    expect((await db.automationRun.findFirstOrThrow({ where: { id: made.runId } })).status).toBe("DISMISSED");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_STEP_DISMISSED", resourceId: made.runId } });
    expect(JSON.stringify(audit?.after)).toContain("ZZ UX TEST handled by phone");

    await runPass(fx.workspaceId);
    expect(ai.complete).not.toHaveBeenCalled();
  });

  it("after a restore closed several steps, dismissing one closes them all, and none can be retried", async () => {
    const fx = await makeBuilderFixture("au-step-dismiss-restored");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [
        { position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" },
        { position: 1, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" },
      ],
    });
    await dismissStepRun(fx.staff.ctx, { stepRunId: made.stepIds[1]!, note: "ZZ UX TEST not needed" });
    expect((await db.automationStepRun.findMany({ where: { runId: made.runId } })).map((step) => step.status)).toEqual(["DISMISSED", "DISMISSED"]);
    await expect(retryStepRun(fx.staff.ctx, { stepRunId: made.stepIds[0]! })).rejects.toThrow("This run was dismissed, so its steps cannot be retried.");
  });

  it("needs a note, and refuses a step that is not waiting for attention", async () => {
    const fx = await makeBuilderFixture("au-step-dismiss-refuse");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
    });
    await expect(dismissStepRun(fx.staff.ctx, { stepRunId: made.stepIds[0], note: "   " })).rejects.toThrow(ValidationError);
    const running = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "RUNNING",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "PENDING" }],
    });
    await expect(dismissStepRun(fx.staff.ctx, { stepRunId: running.stepIds[0], note: "ZZ UX TEST" })).rejects.toThrow("Only a step that needs attention can be dismissed.");
  });
});

describe("archive hands open steps to Needs attention", () => {
  it("sends a waiting step of an archived automation to Needs attention on the next run of the runner", async () => {
    const fx = await makeBuilderFixture("au-step-archive");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "RUNNING",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "PENDING" }],
    });
    await archiveAutomation(fx.staff.ctx, { automationId: made.automationId });
    await runPass(fx.workspaceId);
    const step = await db.automationStepRun.findFirstOrThrow({ where: { id: made.stepIds[0] } });
    expect(step).toMatchObject({ status: "NEEDS_ATTENTION", lastErrorCode: "ARCHIVED" });
    expect((await db.automationRun.findFirstOrThrow({ where: { id: made.runId } })).status).toBe("NEEDS_ATTENTION");
    expect(ai.complete).not.toHaveBeenCalled();
  });
});
