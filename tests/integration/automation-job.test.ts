import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { automationsRunJob } from "@/lib/jobs/jobs/automations-run";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// The job itself: one deadline for all workspaces, and a fresh clock for each. The AI call is mocked and never answers. Made-up data only.
// The workspace list is narrowed to this file's own, so the job never touches another test's rows.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));
vi.mock("@/server/automations/actions/ai-review/ai-review-constants", () => ({ AI_REVIEW_TIMEOUT_MS: 200 }));
vi.mock("@/server/automations/run/automation-run-constants", async (original) => ({
  ...(await original<typeof import("@/server/automations/run/automation-run-constants")>()),
  RUN_BUDGET_MS: 0,
}));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: vi.fn() }));
const finishedAt: number[] = [];
vi.mock("@/server/automations/run/run-workspace-automations", async (original) => {
  const actual = await original<typeof import("@/server/automations/run/run-workspace-automations")>();
  return {
    runWorkspaceAutomations: vi.fn(async (...args: Parameters<typeof actual.runWorkspaceAutomations>) => {
      const counts = await actual.runWorkspaceAutomations(...args);
      finishedAt.push(Date.now());
      return counts;
    }),
  };
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setUp(label: string, events: number) {
  const fx = await makeResponseFixture(label);
  const { workspaceId } = fx;
  workspaces.push(workspaceId);
  const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
  for (let i = 0; i < events; i += 1) {
    const response = await fx.addResponse();
    await db.automationEvent.create({
      data: {
        workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: fx.formId,
        actorType: "SYSTEM", actorName: "ZZ UX TEST", availableAt: new Date(Date.now() - 1000),
      },
    });
  }
  return workspaceId;
}

describe("automations-run job", () => {
  it("shares one deadline between workspaces and reads the clock again for each", async () => {
    const first = await setUp("au-job-a", 2);
    const second = await setUp("au-job-b", 1);
    vi.mocked(listActiveWorkspaceIds).mockResolvedValue([first, second]);
    ai.complete.mockReturnValue(new Promise(() => {}));

    await automationsRunJob({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } } as never);

    const calls = vi.mocked(runWorkspaceAutomations).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]![2]).toEqual(expect.any(Number));
    expect(calls[1]![2]).toBe(calls[0]![2]);
    expect(calls[1]![1]!.getTime()).toBeGreaterThanOrEqual(finishedAt[0]!);
    expect(ai.complete).toHaveBeenCalledTimes(2);
    expect(await db.automationRun.count({ where: { workspaceId: second } })).toBe(1);
  }, 30_000);
});
