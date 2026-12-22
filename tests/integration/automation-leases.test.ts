import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { claimAutomationEvents } from "@/server/automations/run/claim-automation-events";
import { claimStepRuns } from "@/server/automations/run/claim-step-runs";
import { markStepNeedsAttention } from "@/server/automations/run/mark-step-needs-attention";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeClaimedStep } from "./helpers/make-claimed-step";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Leases are counted from the present, and one worn-out step that cannot be closed does not stop the pass. The AI call is mocked.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));
vi.mock("@/server/automations/run/mark-step-needs-attention", async (original) => {
  const actual = await original<typeof import("@/server/automations/run/mark-step-needs-attention")>();
  return { markStepNeedsAttention: vi.fn(actual.markStepNeedsAttention) };
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const MINUTE = 60_000;

async function setUp(label: string) {
  const fx = await makeResponseFixture(label);
  const { workspaceId } = fx;
  workspaces.push(workspaceId);
  const response = await fx.addResponse();
  const claim = await makeClaimedStep({ workspaceId, ownerId: fx.staff.userId, formId: fx.formId, subjectId: response.id });
  return { fx, workspaceId, claim, ctx: makeSystemCtx(workspaceId, "Automations", []) };
}

describe("automation leases and sweeps", () => {
  it("counts a lease from the present, not from the clock the pass read earlier", async () => {
    const t = await setUp("au-lease");
    const due = new Date(Date.now() - 20 * MINUTE);
    await db.automationStepRun.update({ where: { id: t.claim.stepRunId }, data: { status: "PENDING", claimToken: null, availableAt: due } });
    await db.automationEvent.updateMany({ where: { workspaceId: t.workspaceId }, data: { status: "PENDING", availableAt: due } });
    const stale = new Date(Date.now() - 10 * MINUTE);
    const floor = Date.now() + 14 * MINUTE;

    const events = await claimAutomationEvents(t.ctx, stale);
    const steps = await claimStepRuns(t.ctx, stale);

    expect([events.length, steps.length]).toEqual([1, 1]);
    expect(events[0]!.leaseExpiresAt!.getTime()).toBeGreaterThanOrEqual(floor);
    expect(steps[0]!.leaseExpiresAt!.getTime()).toBeGreaterThanOrEqual(floor);
  });

  it("still runs the due steps when a worn-out step cannot be closed", async () => {
    const t = await setUp("au-step-sweep");
    await db.automationStepRun.update({ where: { id: t.claim.stepRunId }, data: { attempts: 5, leaseExpiresAt: new Date(Date.now() - 1000) } });
    const automation = await makeAutomation({ workspaceId: t.workspaceId, ownerId: t.fx.staff.userId, trigger: "FORM_SUBMITTED", formId: t.fx.formId });
    await db.automationStep.create({ data: { workspaceId: t.workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
    const response = await t.fx.addResponse();
    await db.automationEvent.create({
      data: { workspaceId: t.workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: t.fx.formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    ai.complete.mockResolvedValue({ text: JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing", tags: [], sections: [] }), model: "zz/model" });
    vi.mocked(markStepNeedsAttention).mockRejectedValueOnce(new Error("ZZ audit failed"));

    // The first automation from setUp has no steps, so only the second one makes a run here.
    expect(await runWorkspaceAutomations(t.ctx, new Date(Date.now() + 1000))).toMatchObject({ matched: 1, ran: 1 });
    expect(markStepNeedsAttention).toHaveBeenCalled();
  });
});
