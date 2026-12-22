import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { enableAutomation } from "@/server/automations/enable-automation";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// Two turn-ons of AI review on one form, held so that their transactions overlap for certain: without the form lock both would see no rival.
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));
const gate = vi.hoisted(() => ({ arrived: 0, open: () => undefined as void }));
vi.mock("@/server/automations/find-enabled-ai-review-rival", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/automations/find-enabled-ai-review-rival")>();
  const both = new Promise<void>((resolve) => (gate.open = () => resolve()));
  return {
    findEnabledAiReviewRival: async (...args: Parameters<typeof real.findEnabledAiReviewRival>) => {
      const rival = await real.findEnabledAiReviewRival(...args);
      // Only the check inside a transaction waits (a transaction client has no $connect). With the lock, the second one cannot get here
      // until the first commits, so the wait has a limit.
      if (typeof (args[0] as { $connect?: unknown }).$connect !== "function") {
        gate.arrived += 1;
        if (gate.arrived >= 2) gate.open();
        await Promise.race([both, new Promise((resolve) => setTimeout(resolve, 700))]);
      }
      return rival;
    },
  };
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("two turn-ons of AI review on one form at once", () => {
  it("turns on only one", async () => {
    const fx = await makeBuilderFixture("au-enable-overlap");
    workspaces.push(fx.workspaceId);
    const ids: string[] = [];
    for (let index = 0; index < 2; index++) {
      const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
      await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
      ids.push(automation.id);
    }
    const results = await Promise.allSettled(ids.map((id) => enableAutomation(fx.staff.ctx, { automationId: id })));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await db.automation.count({ where: { id: { in: ids }, status: "ENABLED" } })).toBe(1);
    expect(gate.arrived).toBeGreaterThan(0);
  });
});
