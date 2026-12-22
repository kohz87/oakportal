import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { loadActiveMemberRoleId } from "@/lib/workspace/load-active-member-role-id";
import { loadFormSubmissionFacts } from "@/server/automations/facts/load-form-submission-facts";
import { recordStepSuccess } from "@/server/automations/run/record-step-success";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { skipAutomationEvent } from "@/server/automations/run/skip-automation-event";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// What the runner does when something goes wrong part way: a throw, a slow provider, a lost worker, a paused or ownerless automation.
// The AI call is mocked. Made-up data only.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));
vi.mock("@/server/automations/actions/ai-review/ai-review-constants", () => ({ AI_REVIEW_TIMEOUT_MS: 200 }));
vi.mock("@/server/automations/run/skip-automation-event", async (original) => {
  const actual = await original<typeof import("@/server/automations/run/skip-automation-event")>();
  return { skipAutomationEvent: vi.fn(actual.skipAutomationEvent) };
});
vi.mock("@/lib/workspace/load-active-member-role-id", async (original) => {
  const actual = await original<typeof import("@/lib/workspace/load-active-member-role-id")>();
  return { loadActiveMemberRoleId: vi.fn(actual.loadActiveMemberRoleId) };
});
vi.mock("@/server/automations/run/record-step-success", async (original) => {
  const actual = await original<typeof import("@/server/automations/run/record-step-success")>();
  return { recordStepSuccess: vi.fn(actual.recordStepSuccess) };
});
vi.mock("@/server/automations/facts/load-form-submission-facts", async (original) => {
  const actual = await original<typeof import("@/server/automations/facts/load-form-submission-facts")>();
  return { loadFormSubmissionFacts: vi.fn(actual.loadFormSubmissionFacts) };
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const REPLY = { text: JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing to follow up", tags: [], sections: [] }), model: "zz/model" };
const LATER = () => new Date(Date.now() + 1000);

// A workspace with one enabled AI review automation; event() adds a response and its unmatched event.
async function setUp(label: string) {
  const fx = await makeResponseFixture(label);
  const { workspaceId } = fx;
  workspaces.push(workspaceId);
  const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
  const ctx = makeSystemCtx(workspaceId, "Automations", []);
  const event = async (over: Record<string, unknown> = {}) => {
    const response = await fx.addResponse();
    const row = await db.automationEvent.create({
      data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: fx.formId, actorType: "SYSTEM", actorName: "ZZ UX TEST", ...over },
    });
    return { response, row };
  };
  const step = () => db.automationStepRun.findFirstOrThrow({ where: { workspaceId } });
  return { fx, workspaceId, automation, ctx, event, step };
}

describe("automation runner recovery", () => {
  it("carries on with the other steps when one throws outside its action", async () => {
    const t = await setUp("au-throw");
    await t.event();
    await t.event();
    ai.complete.mockReset().mockResolvedValue(REPLY);
    vi.mocked(loadActiveMemberRoleId).mockRejectedValueOnce(new Error("ZZ pool timeout"));

    expect(await runWorkspaceAutomations(t.ctx, LATER())).toEqual({ matched: 2, ran: 1, failed: 1, needsAttention: 0 });
    const steps = await db.automationStepRun.findMany({ where: { workspaceId: t.workspaceId } });
    expect(steps.map((step) => step.status).sort()).toEqual(["FAILED_RETRYABLE", "SUCCEEDED"]);
    expect(steps.map((step) => step.attempts)).toEqual([1, 1]);
  });

  it("does not ask the AI twice when the worker is lost after the review was written", async () => {
    const t = await setUp("au-lost");
    await t.event();
    ai.complete.mockReset().mockResolvedValue(REPLY);
    vi.mocked(recordStepSuccess).mockRejectedValueOnce(new Error("ZZ lost"));

    await runWorkspaceAutomations(t.ctx, LATER());
    expect((await t.step()).status).toBe("FAILED_RETRYABLE");
    await runWorkspaceAutomations(t.ctx, new Date(Date.now() + 10 * 60 * 1000));
    expect((await t.step()).status).toBe("SUCCEEDED");
    expect(ai.complete).toHaveBeenCalledTimes(1);
  });

  it("gives up on an AI call that does not answer, and writes a failed review after the last try", async () => {
    const t = await setUp("au-slow");
    const { response } = await t.event();
    ai.complete.mockReset().mockReturnValue(new Promise(() => {}));

    await runWorkspaceAutomations(t.ctx, LATER());
    expect((await t.step()).status).toBe("FAILED_RETRYABLE");

    await db.automationStepRun.updateMany({ where: { workspaceId: t.workspaceId }, data: { attempts: 4, availableAt: new Date() } });
    await runWorkspaceAutomations(t.ctx, LATER());
    const step = await t.step();
    expect(step.status).toBe("NEEDS_ATTENTION");
    expect(step.lastError).not.toContain("tried again");
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.aiReviewStatus).toBe("failed");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, action: "AUTOMATION_STEP_FAILED" } });
    expect(audit.after).toMatchObject({ automationId: t.automation.id, runId: step.runId, ownerUserId: t.fx.staff.userId });
    const review = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, action: "FORM_AI_REVIEW" } });
    expect(review.after).toMatchObject({ automationId: t.automation.id, runId: step.runId, ownerUserId: t.fx.staff.userId });
    expect(review.actorName).toContain(t.automation.name);
    expect(ai.complete.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
  }, 20_000);

  it("leaves a paused automation's steps alone, without using a try", async () => {
    const t = await setUp("au-paused");
    await t.event();
    ai.complete.mockReset().mockRejectedValue(new Error("ZZ down"));
    await runWorkspaceAutomations(t.ctx, LATER());
    await db.automation.update({ where: { id: t.automation.id }, data: { status: "PAUSED" } });
    const before = await t.step();

    await runWorkspaceAutomations(t.ctx, new Date(Date.now() + 10 * 60 * 1000));
    const after = await t.step();
    expect([after.status, after.attempts, after.availableAt]).toEqual([before.status, before.attempts, before.availableAt]);
    expect(ai.complete).toHaveBeenCalledTimes(1);
  });

  it("sends the step of an archived automation to a person", async () => {
    const t = await setUp("au-archived");
    await t.event();
    ai.complete.mockReset().mockRejectedValue(new Error("ZZ down"));
    await runWorkspaceAutomations(t.ctx, LATER());
    await db.automation.update({ where: { id: t.automation.id }, data: { status: "ARCHIVED" } });
    await runWorkspaceAutomations(t.ctx, new Date(Date.now() + 10 * 60 * 1000));
    expect((await t.step()).lastErrorCode).toBe("ARCHIVED");
  });

  it("pauses the automation when its owner is no longer a member", async () => {
    const t = await setUp("au-left");
    await t.event();
    ai.complete.mockReset();
    vi.mocked(loadActiveMemberRoleId).mockResolvedValueOnce(null);
    await runWorkspaceAutomations(t.ctx, LATER());
    expect((await t.step()).lastErrorCode).toBe("OWNER_CANNOT_RUN");
    const paused = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, action: "AUTOMATION_PAUSED" } });
    expect(paused.after).toMatchObject({ automationId: t.automation.id, ownerUserId: t.fx.staff.userId });
    expect(ai.complete).not.toHaveBeenCalled();
  });

  it("skips, with an audit entry, an event whose worker was lost on its last try", async () => {
    const t = await setUp("au-worn");
    const { row } = await t.event({ status: "PROCESSING", attempts: 5, claimToken: "00000000-0000-4000-8000-000000000002", leaseExpiresAt: new Date(Date.now() - 1000) });
    await runWorkspaceAutomations(t.ctx, LATER());
    const event = await db.automationEvent.findFirstOrThrow({ where: { id: row.id } });
    expect(event.status).toBe("SKIPPED");
    expect(event.lastError).toBeTruthy();
    expect(await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: "AUTOMATION_EVENT_SKIPPED" } })).toBe(1);
  });

  it("skips, with an audit entry, an event that could not be matched on its last try", async () => {
    const t = await setUp("au-unmatched");
    const { row } = await t.event({ attempts: 4 });
    vi.mocked(loadFormSubmissionFacts).mockRejectedValueOnce(new Error("ZZ read failed"));
    await runWorkspaceAutomations(t.ctx, LATER());
    expect((await db.automationEvent.findFirstOrThrow({ where: { id: row.id } })).status).toBe("SKIPPED");
    expect(await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: "AUTOMATION_EVENT_SKIPPED" } })).toBe(1);
  });

  it("still runs the due steps when a worn-out event cannot be skipped", async () => {
    const t = await setUp("au-sweep");
    await t.event({ status: "PROCESSING", attempts: 5, claimToken: "00000000-0000-4000-8000-000000000003", leaseExpiresAt: new Date(Date.now() - 1000) });
    await t.event();
    ai.complete.mockReset().mockResolvedValue(REPLY);
    vi.mocked(skipAutomationEvent).mockRejectedValueOnce(new Error("ZZ audit failed"));
    expect(await runWorkspaceAutomations(t.ctx, LATER())).toMatchObject({ matched: 1, ran: 1 });
  });

  it("carries on when recording a failed match fails too", async () => {
    const t = await setUp("au-record");
    await t.event({ attempts: 4 });
    await t.event();
    ai.complete.mockReset().mockResolvedValue(REPLY);
    vi.mocked(loadFormSubmissionFacts).mockRejectedValueOnce(new Error("ZZ read failed"));
    vi.mocked(skipAutomationEvent).mockRejectedValueOnce(new Error("ZZ audit failed"));
    expect(await runWorkspaceAutomations(t.ctx, LATER())).toMatchObject({ matched: 1, ran: 1 });
  });

  it("starts no more than one step per workspace once the job's time is used up, and gives the rest back", async () => {
    const first = await setUp("au-budget-a");
    const second = await setUp("au-budget-b");
    await first.event();
    await first.event();
    await second.event();
    ai.complete.mockReset().mockReturnValue(new Promise(() => {}));
    const deadline = Date.now();

    await runWorkspaceAutomations(first.ctx, LATER(), deadline);
    await runWorkspaceAutomations(second.ctx, LATER(), deadline);

    expect(ai.complete).toHaveBeenCalledTimes(2);
    const left = await db.automationStepRun.findMany({ where: { workspaceId: first.workspaceId } });
    expect(left.map((step) => [step.status, step.attempts]).sort()).toEqual([["FAILED_RETRYABLE", 1], ["PENDING", 0]]);
    expect(await db.automationRun.count({ where: { workspaceId: second.workspaceId } })).toBe(1);
  }, 20_000);

  it("gives back the claimed steps it has no time to start, without using a try", async () => {
    const t = await setUp("au-giveback");
    await t.event();
    await t.event();
    await t.event();
    const deadline = Date.now() + 60_000;
    // All three steps are claimed in time; the first AI call then takes the job past its deadline.
    let clock: { mockRestore: () => void } | undefined;
    ai.complete.mockReset().mockImplementation(async () => {
      clock = vi.spyOn(Date, "now").mockReturnValue(deadline + 1);
      return REPLY;
    });
    try {
      await runWorkspaceAutomations(t.ctx, LATER(), deadline);
    } finally {
      clock?.mockRestore();
    }
    expect(ai.complete).toHaveBeenCalledTimes(1);
    const steps = await db.automationStepRun.findMany({ where: { workspaceId: t.workspaceId } });
    expect(steps.map((step) => [step.status, step.attempts, step.claimToken]).sort()).toEqual([["PENDING", 0, null], ["PENDING", 0, null], ["SUCCEEDED", 1, null]]);
  });

  it("skips, with an audit entry, an event whose response was deleted before the match", async () => {
    const t = await setUp("au-gone");
    const { row, response } = await t.event();
    await db.formSubmission.update({ where: { id: response.id }, data: { deletedAt: new Date() } });
    await runWorkspaceAutomations(t.ctx, LATER());
    const event = await db.automationEvent.findFirstOrThrow({ where: { id: row.id } });
    expect([event.status, event.matchedAt !== null]).toEqual(["SKIPPED", true]);
    expect(await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: "AUTOMATION_EVENT_SKIPPED" } })).toBe(1);
  });

  // Pins the choice in CONTRACTS 8k (DECISIONS 17).
  it("does not run a not-yet-matched event for an automation that was paused after it", async () => {
    const t = await setUp("au-paused-first");
    const { row } = await t.event();
    await db.automation.update({ where: { id: t.automation.id }, data: { status: "PAUSED" } });
    await runWorkspaceAutomations(t.ctx, LATER());
    await db.automation.update({ where: { id: t.automation.id }, data: { status: "ENABLED" } });
    await runWorkspaceAutomations(t.ctx, LATER());
    expect((await db.automationEvent.findFirstOrThrow({ where: { id: row.id } })).status).toBe("DONE");
    expect(await db.automationRun.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
  });
});
