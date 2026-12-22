import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ConflictError } from "@/lib/errors";
import { rerunAiReview } from "@/server/automations/rerun-ai-review";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// Re-run AI review while a review is still being written, asked twice at once, and with conditions that are not met. The AI is mocked.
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

async function makeReviewed(label: string, conditions: object = {}) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: { name: "Mei Ling Tan" } });
  const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  await db.automation.update({ where: { id: automation.id }, data: { conditions } });
  await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
  return { fx, response, automation };
}

function runPass(workspaceId: string) {
  return runWorkspaceAutomations(makeSystemCtx(workspaceId, "ZZ UX TEST runner", []), new Date(Date.now() + 1000));
}

describe("re-run AI review guard", () => {
  it("is refused while the AI is still answering an earlier request", async () => {
    const { fx, response, automation } = await makeReviewed("au-guard-flight");
    let answer!: () => void;
    let asked!: () => void;
    const called = new Promise<void>((resolve) => (asked = resolve));
    ai.complete.mockImplementation(() => {
      asked();
      return new Promise((resolve) => (answer = () => resolve({ text: REVIEW_REPLY, model: "zz/model" })));
    });
    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    const pass = runPass(fx.workspaceId);
    await called;
    const second = await rerunAiReview(fx.staff.ctx, { submissionId: response.id }).catch((err: unknown) => err);
    answer();
    await pass;
    expect(second).toBeInstanceOf(ConflictError);
    await runPass(fx.workspaceId);
    expect(await db.automationRun.count({ where: { automationId: automation.id } })).toBe(1);
  });

  it("writes one audit entry for two requests made at the same moment", async () => {
    const { fx, response } = await makeReviewed("au-guard-audit");
    for (let round = 0; round < 3; round++) {
      await Promise.allSettled([rerunAiReview(fx.staff.ctx, { submissionId: response.id }), rerunAiReview(fx.staff.ctx, { submissionId: response.id })]);
      await runPass(fx.workspaceId);
    }
    const events = await db.automationEvent.count({ where: { workspaceId: fx.workspaceId, eventKey: { startsWith: "rerun:" } } });
    const audits = await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_AI_REVIEW_RERUN" } });
    expect(audits).toBe(events);
  });

  it("makes one skipped run and no AI call when the conditions are not met", async () => {
    const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "equals", value: "Someone Else" }] }] };
    const { fx, response, automation } = await makeReviewed("au-guard-skip", conditions);
    await rerunAiReview(fx.staff.ctx, { submissionId: response.id });
    await runPass(fx.workspaceId);
    const runs = await db.automationRun.findMany({ where: { automationId: automation.id } });
    expect(runs.map((run) => run.status)).toEqual(["SKIPPED"]);
    expect(ai.complete).not.toHaveBeenCalled();
  });
});
