import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ConflictError, ValidationError } from "@/lib/errors";
import { createAutomation } from "@/server/automations/create-automation";
import { enableAutomation } from "@/server/automations/enable-automation";
import { pauseAutomation } from "@/server/automations/pause-automation";
import { rerunAiReview } from "@/server/automations/rerun-ai-review";
import { updateAutomation } from "@/server/automations/update-automation";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// Re-running AI review on a response, and the one-AI-review-per-form rule (DECISIONS 13 and 19). The AI is mocked.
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

function runPass(workspaceId: string) {
  return runWorkspaceAutomations(makeSystemCtx(workspaceId, "ZZ UX TEST runner", []), new Date(Date.now() + 1000));
}

describe("re-run AI review", () => {
  it("makes exactly one new run for each request, and the AI is asked again for each", async () => {
    const fx = await makeBuilderFixture("au-rerun");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "Mei Ling Tan" } });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });

    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    await runPass(fx.workspaceId);
    expect(await db.automationRun.count({ where: { automationId: automation.id } })).toBe(1);
    expect(ai.complete).toHaveBeenCalledTimes(1);

    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    await runPass(fx.workspaceId);
    const runs = await db.automationRun.findMany({ where: { automationId: automation.id }, include: { steps: true } });
    expect(runs).toHaveLength(2);
    expect(ai.complete).toHaveBeenCalledTimes(2);
    const keys = runs.map((run) => run.steps[0]!.effectKey);
    expect(new Set(keys).size).toBe(2);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_AI_REVIEW_RERUN" } })).toBe(2);
  });

  it("runs only the AI review automation, not others on the form", async () => {
    const fx = await makeBuilderFixture("au-rerun-only-ai");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const review = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: review.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    const other = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: other.id, position: 0, actionType: "START_TASK", config: {} } });
    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    await runPass(fx.workspaceId);
    expect((await db.automationRun.findMany({ where: { workspaceId: fx.workspaceId } })).map((run) => run.automationId)).toEqual([review.id]);
  });

  it("keeps the flag of an imported response with no kept details when the new review fails", async () => {
    const fx = await makeBuilderFixture("au-rerun-flag");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {}, hasUnresolvedAiWarning: true });
    const review = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: review.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    ai.complete.mockResolvedValue({ text: "not an answer", model: "zz/model" });
    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    await runPass(fx.workspaceId);
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect([stored.aiReviewStatus, stored.hasUnresolvedAiWarning]).toEqual(["failed", true]);
  });

  it("writes one event for two requests made at the same moment", async () => {
    const fx = await makeBuilderFixture("au-rerun-double");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    await Promise.allSettled([rerunAiReview(fx.staff.ctx, { submissionId: response.id }), rerunAiReview(fx.staff.ctx, { submissionId: response.id })]);
    const events = await db.automationEvent.count({ where: { workspaceId: fx.workspaceId, subjectId: response.id, eventKey: { startsWith: "rerun:" } } });
    expect(events).toBe(1);
  });

  it("is refused when no AI review automation is on for the form", async () => {
    const fx = await makeBuilderFixture("au-rerun-none");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const paused = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "PAUSED" });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: paused.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    await expect(rerunAiReview(fx.staff.ctx, { submissionId: response.id })).rejects.toThrow(ValidationError);
    expect(await db.automationEvent.count({ where: { workspaceId: fx.workspaceId, subjectId: response.id } })).toBe(0);
  });
});

describe("one AI review automation per form", () => {
  it("turns on only one of two AI review automations for the same form, when both are turned on at once", async () => {
    const fx = await makeBuilderFixture("au-one-review");
    workspaces.push(fx.workspaceId);
    const ids: string[] = [];
    for (const name of ["ZZ UX TEST review one", "ZZ UX TEST review two"]) {
      const created = await createAutomation(fx.staff.ctx, { name, trigger: "FORM_SUBMITTED", formId: fx.formId });
      await updateAutomation(fx.staff.ctx, {
        automationId: created.id,
        name,
        trigger: "FORM_SUBMITTED",
        formId: fx.formId,
        conditions: {},
        steps: [{ actionType: "AI_REVIEW", config: {} }],
      });
      ids.push(created.id);
    }
    const results = await Promise.allSettled(ids.map((id) => enableAutomation(fx.staff.ctx, { automationId: id })));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    const statuses = (await db.automation.findMany({ where: { id: { in: ids } }, select: { status: true } })).map((row) => row.status).sort();
    expect(statuses).toEqual(["DRAFT", "ENABLED"]);
  });

  it("never has two on at once, whatever order they are turned on and paused in", async () => {
    const fx = await makeBuilderFixture("au-one-review-any");
    workspaces.push(fx.workspaceId);
    const ids: string[] = [];
    for (let index = 0; index < 3; index++) {
      const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
      await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
      ids.push(automation.id);
    }
    const call = fc.record({ enable: fc.boolean(), index: fc.nat({ max: 2 }) });
    await fc.assert(
      fc.asyncProperty(fc.array(fc.array(call, { minLength: 1, maxLength: 3 }), { minLength: 1, maxLength: 4 }), async (rounds) => {
        for (const round of rounds) {
          await Promise.allSettled(round.map(({ enable, index }) => (enable ? enableAutomation : pauseAutomation)(fx.staff.ctx, { automationId: ids[index]! })));
          expect(await db.automation.count({ where: { id: { in: ids }, status: "ENABLED" } })).toBeLessThanOrEqual(1);
        }
      }),
      { numRuns: 8 },
    );
  }, 60_000);

  it("refuses to save a third AI review automation while one is on for the form", async () => {
    const fx = await makeBuilderFixture("au-one-review-save");
    workspaces.push(fx.workspaceId);
    const on = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST on", trigger: "FORM_SUBMITTED", formId: fx.formId });
    await updateAutomation(fx.staff.ctx, { automationId: on.id, name: "ZZ UX TEST on", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions: {}, steps: [{ actionType: "AI_REVIEW", config: {} }] });
    await enableAutomation(fx.staff.ctx, { automationId: on.id });
    const draft = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST draft", trigger: "FORM_SUBMITTED", formId: fx.formId });
    await expect(
      updateAutomation(fx.staff.ctx, { automationId: draft.id, name: "ZZ UX TEST draft", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions: {}, steps: [{ actionType: "AI_REVIEW", config: {} }] }),
    ).rejects.toThrow(ConflictError);
  });
});
