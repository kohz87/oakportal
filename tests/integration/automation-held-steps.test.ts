import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { dismissStepRun } from "@/server/automations/dismiss-step-run";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { rerunAiReview } from "@/server/automations/rerun-ai-review";
import { claimStepRuns } from "@/server/automations/run/claim-step-runs";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

// Retry against a re-run that is on its way, and Dismiss when another worker holds a step of the same run.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: {} });
  return { fx, response };
}

describe("retry and re-run of one response's AI review", () => {
  it("refuses to retry an old review step while a re-run is on its way", async () => {
    const { fx, response } = await setup("au-held-retry");
    const old = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
    });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: old.automationId, position: 0, actionType: "AI_REVIEW", config: {} } });
    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });

    await expect(retryStepRun(fx.staff.ctx, { stepRunId: old.stepIds[0] })).rejects.toThrow("already waiting to run");
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: old.stepIds[0] } })).status).toBe("NEEDS_ATTENTION");
  });

  it("lets only one of a retry and a re-run asked at the same moment through", async () => {
    const { fx, response } = await setup("au-held-race");
    const old = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
    });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: old.automationId, position: 0, actionType: "AI_REVIEW", config: {} } });

    const results = await Promise.allSettled([retryStepRun(fx.staff.ctx, { stepRunId: old.stepIds[0] }), rerunAiReview(fx.staff.ctx, { submissionId: response.id })]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });
});

describe("dismiss while another worker holds a step", () => {
  it("leaves the held step alone until its lease ends, and then closes it", async () => {
    const { fx, response } = await setup("au-held-dismiss");
    const made = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [
        { position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" },
        { position: 1, actionType: "AI_REVIEW", status: "PROCESSING" },
      ],
    });
    const lease = new Date(Date.now() + 60_000);
    await db.automationStepRun.update({ where: { id: made.stepIds[1] }, data: { claimToken: "zz-held", leaseExpiresAt: lease } });
    const held = () => db.automationStepRun.findFirstOrThrow({ where: { id: made.stepIds[1] } });
    const runner = makeSystemCtx(fx.workspaceId, "ZZ UX TEST runner", []);

    await dismissStepRun(fx.staff.ctx, { stepRunId: made.stepIds[0], note: "ZZ UX TEST" });
    await claimStepRuns(runner, new Date());
    expect(await held()).toMatchObject({ status: "PROCESSING", claimToken: "zz-held" });
    expect((await db.automationRun.findFirstOrThrow({ where: { id: made.runId } })).status).toBe("DISMISSED");

    await claimStepRuns(runner, new Date(lease.getTime() + 1000));
    expect(await held()).toMatchObject({ status: "DISMISSED", claimToken: null });
  });
});
