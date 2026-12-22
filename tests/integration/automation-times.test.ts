import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// The job reads the clock once per pass, but outcomes happen later: nothing may finish before it started. The AI call is mocked.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const REPLY = JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing to follow up", tags: [], sections: [] });
const slowReply = (text: string) => async () => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { text, model: "zz/model" };
};

// One response and its unmatched event, run with the clock read before the pass, as the job does.
async function runOnce(label: string, conditions?: object) {
  const fx = await makeResponseFixture(label);
  const { workspaceId } = fx;
  workspaces.push(workspaceId);
  const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  if (conditions) await db.automation.update({ where: { id: automation.id }, data: { conditions } });
  await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
  const response = await fx.addResponse();
  await db.automationEvent.create({
    data: {
      workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: fx.formId,
      actorType: "SYSTEM", actorName: "ZZ UX TEST", availableAt: new Date(Date.now() - 1000),
    },
  });
  await runWorkspaceAutomations(makeSystemCtx(workspaceId, "Automations", []), new Date());
  const run = await db.automationRun.findFirstOrThrow({ where: { workspaceId } });
  const step = await db.automationStepRun.findFirst({ where: { workspaceId } });
  const event = await db.automationEvent.findFirstOrThrow({ where: { workspaceId } });
  return { run, step, event };
}

describe("automation run and step times", () => {
  it.each([
    ["au-time-ok", REPLY, "SUCCEEDED"],
    ["au-time-bad", "not an answer", "NEEDS_ATTENTION"],
  ])("does not finish a step before it started (%s)", async (label, text, status) => {
    ai.complete.mockReset().mockImplementation(slowReply(text));
    const { run, step } = await runOnce(label);
    expect([step!.status, run.status]).toEqual([status, status]);
    expect(step!.finishedAt!.getTime()).toBeGreaterThan(step!.startedAt!.getTime());
    expect(run.finishedAt!.getTime()).toBeGreaterThanOrEqual(step!.finishedAt!.getTime());
    expect(run.finishedAt!.getTime()).toBeGreaterThan(run.createdAt.getTime());
    expect(step!.createdAt).toEqual(run.createdAt);
  });

  it("times a skipped run and its event's match from one clock", async () => {
    ai.complete.mockReset();
    const { run, event } = await runOnce("au-time-skip", { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "equals", value: "ZZ nobody" }] }] });
    expect(run.status).toBe("SKIPPED");
    expect(run.finishedAt!.getTime()).toBeGreaterThanOrEqual(run.createdAt.getTime());
    expect(event.matchedAt).toEqual(run.createdAt);
    expect(ai.complete).not.toHaveBeenCalled();
  });
});
