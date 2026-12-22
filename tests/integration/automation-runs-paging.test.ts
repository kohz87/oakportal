import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countAutomationRuns } from "@/server/automations/count-automation-runs";
import { listAutomationRuns } from "@/server/automations/list-automation-runs";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// Seven runs of one automation, all made in the same instant (so only the id can tell them apart), two of them skipped.
async function sevenRuns() {
  const fx = await makeBuilderFixture("au-runs-paging");
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: { name: "ZZ UX TEST" } });
  const first = await makeRunWithSteps({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, formId: fx.formId, subjectId: response.id, runStatus: "SUCCEEDED", steps: [] });
  const createdAt = new Date("2026-12-01T02:00:00Z");
  await db.automationRun.update({ where: { id: first.runId }, data: { createdAt } });
  for (let i = 0; i < 6; i++) {
    const event = await db.automationEvent.create({
      data: { workspaceId: fx.workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id + ":" + randomUUID(), subjectId: response.id, formId: fx.formId, status: "DONE", actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    await db.automationRun.create({
      data: { workspaceId: fx.workspaceId, automationId: first.automationId, eventId: event.id, automationRevision: 1, definition: { revision: 1, conditions: {}, steps: [], skipReason: null }, facts: {}, status: i < 2 ? "SKIPPED" : "SUCCEEDED", createdAt },
    });
  }
  return { ctx: fx.staff.ctx, automationId: first.automationId };
}

describe("run history paging", () => {
  it("pages the whole history with no run repeated or missing, even when runs tie on time", async () => {
    const { ctx, automationId } = await sevenRuns();
    const pages = [1, 2, 3].map((page) => listAutomationRuns(ctx, { automationId, page, limit: 3 }));
    const ids = (await Promise.all(pages)).flat().map((run) => run.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(await countAutomationRuns(ctx, { automationId })).toBe(7);
  });
  it("counts with the same outcome filter the list uses", async () => {
    const { ctx, automationId } = await sevenRuns();
    expect(await countAutomationRuns(ctx, { automationId, outcome: "skipped" })).toBe(2);
    expect(await listAutomationRuns(ctx, { automationId, outcome: "skipped", page: 1, limit: 3 })).toHaveLength(2);
  });
});
