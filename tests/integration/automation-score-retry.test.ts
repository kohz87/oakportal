import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { formatDate } from "@/lib/time/format";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { classifyStepError } from "@/server/automations/run/classify-step-error";
import { ScoreCallError } from "@/server/score/score-call-error";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

// Retry of a Hand to Score step that Score did not answer. Score forgets a webhook id after 24 hours, so a late Retry asks first.
// Nothing runs a step here, so nothing calls Score. Made-up data only.
const HOUR = 60 * 60 * 1000;
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// The code the runner itself stores for a timed-out call, so the check cannot drift from it.
const TIMED_OUT = classifyStepError(new ScoreCallError("Score did not answer in time.", "timeout")).code;

async function stuckStep(label: string, hoursOld: number, lastErrorCode: string | null, options: { actionType?: "HAND_TO_SCORE" | "START_TASK"; earlierFinishedHoursAgo?: number } = {}) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: {} });
  const made = await makeRunWithSteps({
    workspaceId: fx.workspaceId,
    ownerId: fx.staff.userId,
    formId: fx.formId,
    subjectId: response.id,
    runStatus: "NEEDS_ATTENTION",
    steps: [
      ...(options.earlierFinishedHoursAgo === undefined ? [] : [{ position: 0, actionType: "START_TASK" as const, status: "SUCCEEDED" as const }]),
      { position: 1, actionType: options.actionType ?? "HAND_TO_SCORE", status: "NEEDS_ATTENTION" as const },
    ],
  });
  const stepRunId = made.stepIds.at(-1)!;
  if (options.earlierFinishedHoursAgo !== undefined) {
    await db.automationStepRun.update({ where: { id: made.stepIds[0]! }, data: { finishedAt: new Date(Date.now() - options.earlierFinishedHoursAgo * HOUR) } });
  }
  await db.automationStepRun.update({ where: { id: stepRunId }, data: { lastErrorCode, createdAt: new Date(Date.now() - hoursOld * HOUR) } });
  const step = () => db.automationStepRun.findFirstOrThrow({ where: { id: stepRunId } });
  return { fx, automationId: made.automationId, stepRunId, step };
}

describe("retry a Hand to Score step that Score did not answer", () => {
  it("asks first when the step is more than 24 hours old, and changes nothing", async () => {
    const t = await stuckStep("score-retry-ask", 25, TIMED_OUT);
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(
      /^Score may already have this from .+\. Check Score's jobs first, or Retry anyway\.$/,
    );
    expect(await t.step()).toMatchObject({ status: "NEEDS_ATTENTION", lastErrorCode: TIMED_OUT, attempts: 5 });
    expect(await db.auditLog.count({ where: { workspaceId: t.fx.workspaceId, action: "AUTOMATION_STEP_RETRIED" } })).toBe(0);
  });

  it("puts the step back once the person confirms", async () => {
    const t = await stuckStep("score-retry-confirm", 25, TIMED_OUT);
    await retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId, confirmed: true });
    expect(await t.step()).toMatchObject({ status: "PENDING", attempts: 0, lastErrorCode: null });
  });

  it("does not ask when the step is 2 hours old", async () => {
    const t = await stuckStep("score-retry-fresh", 2, TIMED_OUT);
    await retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId });
    expect((await t.step()).status).toBe("PENDING");
  });

  // Whatever stopped it last, an earlier try may have reached Score: a restore, a try stopped part way, an owner who lost access,
  // a refusal on a later try, or no code at all.
  it.each(["RESTORED", "LEASE_LOST", "OWNER_CANNOT_RUN", "VALIDATION_FAILED", null])("asks whatever the last error was: %s", async (code) => {
    const t = await stuckStep("score-retry-code-" + String(code).toLowerCase().replace(/_/g, "-"), 25, code);
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(/^Score may already have this from /);
    expect((await t.step()).status).toBe("NEEDS_ATTENTION");
  });

  it("asks when the automation is paused too", async () => {
    const t = await stuckStep("score-retry-paused", 25, "RESTORED");
    await db.automation.update({ where: { id: t.automationId }, data: { status: "PAUSED" } });
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(/^Score may already have this from /);
  });

  // After a restore the age proves nothing: the Score call may be from the history the backup threw away, later than the steps before it here.
  it("asks for a restored step 2 hours old", async () => {
    const t = await stuckStep("score-retry-restored-fresh", 2, "RESTORED");
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(/^Score may already have this from /);
    expect((await t.step()).status).toBe("NEEDS_ATTENTION");
  });

  it("asks for a restored step whose earlier step finished again after the restore, naming the day the run was made", async () => {
    const t = await stuckStep("score-retry-restored-late", 72, "RESTORED", { earlierFinishedHoursAgo: 2 });
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(
      "Score may already have this from " + formatDate(new Date(Date.now() - 72 * HOUR)) + ".",
    );
  });

  it("does not ask for another kind of restored step", async () => {
    const t = await stuckStep("score-retry-restored-task", 2, "RESTORED", { actionType: "START_TASK" });
    await retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId });
    expect((await t.step()).status).toBe("PENDING");
  });

  it("does not ask for another kind of step", async () => {
    const t = await stuckStep("score-retry-task", 25, TIMED_OUT, { actionType: "START_TASK" });
    await retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId });
    expect((await t.step()).status).toBe("PENDING");
  });

  // Score cannot have been called before the step ahead of this one finished.
  it("does not ask when the step before finished 2 hours ago, however old the run is", async () => {
    const t = await stuckStep("score-retry-late-step", 72, TIMED_OUT, { earlierFinishedHoursAgo: 2 });
    await retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId });
    expect((await t.step()).status).toBe("PENDING");
  });

  it("names the day the step before finished, not the day the run was made", async () => {
    const t = await stuckStep("score-retry-date", 24 * 6, TIMED_OUT, { earlierFinishedHoursAgo: 24 * 3 });
    await expect(retryStepRun(t.fx.staff.ctx, { stepRunId: t.stepRunId })).rejects.toThrow(
      "Score may already have this from " + formatDate(new Date(Date.now() - 24 * 3 * HOUR)) + ".",
    );
  });
});
