import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import fc from "fast-check";
import type { AutomationStatus, AutomationStepStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { findDueStepIds } from "@/server/automations/run/find-due-step-ids";
import { isTakeableStep } from "@/server/automations/run/is-takeable-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";

// The raw SQL in findDueStepIds repeats the takeable rule; this ties it to the in-memory twin on random rows. Made-up data only.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const NOW = new Date("2026-12-21T06:00:00.000Z");
// Around "now", the instant itself included.
const timeArb = fc.constantFrom(-60_000, -1, 0, 1, 60_000).map((delta) => new Date(NOW.getTime() + delta));
const stepArb = fc.record({
  status: fc.constantFrom<AutomationStepStatus>("PENDING", "FAILED_RETRYABLE", "PROCESSING", "SUCCEEDED", "NEEDS_ATTENTION", "DISMISSED"),
  availableAt: timeArb,
  leaseExpiresAt: fc.option(timeArb, { nil: null }),
  attempts: fc.integer({ min: 4, max: 6 }),
});
const runArb = fc.record({
  automation: fc.record({ status: fc.constantFrom<AutomationStatus>("DRAFT", "ENABLED", "PAUSED", "ARCHIVED"), deleted: fc.boolean() }),
  steps: fc.array(stepArb, { minLength: 1, maxLength: 3 }),
  dismissed: fc.boolean(),
});

describe("findDueStepIds (property)", () => {
  it("returns exactly the steps the in-memory rule, the step order, the run and the automation's status allow", async () => {
    const workspaceId = (await makeWorkspace("ZZ UX TEST due steps")).id;
    workspaces.push(workspaceId);
    const ownerId = (await makeUser({ name: "ZZ UX TEST member" })).id;
    const ctx = makeSystemCtx(workspaceId, "ZZ UX TEST claimer", []);
    let round = 0;

    await fc.assert(
      fc.asyncProperty(fc.array(runArb, { minLength: 1, maxLength: 4 }), async (runs) => {
        await db.automationStepRun.deleteMany({ where: { workspaceId } });
        const expected: string[] = [];
        for (const [index, plan] of runs.entries()) {
          const tag = "ZZ" + (round += 1) + "_" + index;
          const automation = await makeAutomation({ workspaceId, ownerId, trigger: "COMPANY_CREATED", status: plan.automation.status });
          if (plan.automation.deleted) await db.automation.update({ where: { id: automation.id }, data: { deletedAt: NOW } });
          const event = await db.automationEvent.create({
            data: { workspaceId, trigger: "COMPANY_CREATED", eventKey: "company:" + tag, subjectId: tag, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
          });
          const run = await db.automationRun.create({ data: { workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: {}, facts: {}, status: plan.dismissed ? "DISMISSED" : "RUNNING" } });
          const open = plan.automation.deleted || (plan.automation.status !== "DRAFT" && plan.automation.status !== "PAUSED");
          for (const [position, step] of plan.steps.entries()) {
            const row = await db.automationStepRun.create({ data: { workspaceId, runId: run.id, position, actionType: "AI_REVIEW", effectKey: tag + "_" + position, ...step } });
            const earlierDone = plan.steps.slice(0, position).every((earlier) => earlier.status === "SUCCEEDED");
            if (open && !plan.dismissed && earlierDone && isTakeableStep(step, NOW)) expected.push(row.id);
          }
        }
        const found = await findDueStepIds(ctx, NOW, 100);
        expect(found.map((step) => step.id).sort()).toEqual(expected.sort());
      }),
      { numRuns: 25 },
    );
  }, 60_000);
});
