import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { createAutomation } from "@/server/automations/create-automation";
import { dismissStepRun } from "@/server/automations/dismiss-step-run";
import { listAutomationRuns } from "@/server/automations/list-automation-runs";
import { lockFormAutomations } from "@/server/automations/lock-form-automations";
import { updateAutomation } from "@/server/automations/update-automation";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

// Run history days, conditions checked at save, the dismiss note in the audit, and the form lock.
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function makeStuck(label: string) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: {} });
  const made = await makeRunWithSteps({
    workspaceId: fx.workspaceId,
    ownerId: fx.staff.userId,
    formId: fx.formId,
    subjectId: response.id,
    runStatus: "NEEDS_ATTENTION",
    steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
  });
  return { fx, ...made };
}

describe("run history From day", () => {
  it("is a Singapore day: a run made at 2 am that day is listed", async () => {
    const { fx, automationId, runId } = await makeStuck("au-since");
    await db.automationRun.update({ where: { id: runId }, data: { createdAt: new Date("2026-12-21T02:00:00+08:00") } });
    const listed = await listAutomationRuns(fx.staff.ctx, { automationId, since: "2026-12-21" });
    expect(listed.map((run) => run.id)).toEqual([runId]);
    expect(await listAutomationRuns(fx.staff.ctx, { automationId, since: "2026-12-22" })).toEqual([]);
  });
});

describe("conditions are checked against the form at save", () => {
  it("refuses a condition on a question the form does not have", async () => {
    const fx = await makeBuilderFixture("au-save-cond");
    workspaces.push(fx.workspaceId);
    const { id } = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST cond", trigger: "FORM_SUBMITTED", formId: fx.formId });
    const save = (fieldKey: string) =>
      updateAutomation(fx.staff.ctx, {
        automationId: id,
        name: "ZZ UX TEST cond",
        trigger: "FORM_SUBMITTED",
        formId: fx.formId,
        conditions: { groups: [{ logic: "and", rules: [{ fieldKey, operator: "not_empty" }] }] },
        steps: [],
      });
    await expect(save("answer.nope")).rejects.toThrow(ValidationError);
    await expect(save("answer.name")).resolves.toMatchObject({ id });
  });
});

describe("dismiss note", () => {
  it("is masked in the audit entry", async () => {
    const { fx, runId, stepIds } = await makeStuck("au-note-mask");
    await dismissStepRun(fx.staff.ctx, { stepRunId: stepIds[0]!, note: "ZZ UX TEST checked S1234567D by phone" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_STEP_DISMISSED", resourceId: runId } });
    expect(JSON.stringify(audit.after)).toContain("checked");
    expect(JSON.stringify(audit.after)).not.toContain("S1234567D");
  });
});

describe("the form lock", () => {
  it("does not make a public submission wait", async () => {
    const fx = await makeBuilderFixture("au-lock-submit");
    workspaces.push(fx.workspaceId);
    const respondent: Ctx = { userId: null, workspaceId: fx.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: fx.formId };
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    // The lock is held by one request while another submits. A lock that blocks the submission would run past the limit.
    const holding = getScopedDb(fx.staff.ctx).$transaction(async (tx) => {
      await lockFormAutomations(tx, fx.workspaceId, fx.formId);
      locked();
      await released;
    });
    await isLocked;
    const submitted = submitFormAnswers(respondent, { formId: fx.formId, answers: { name: "ZZ UX TEST" } });
    let timer: NodeJS.Timeout | undefined;
    const limit = new Promise<string>((resolve) => (timer = setTimeout(() => resolve("blocked"), 2000)));
    const first = await Promise.race([submitted.then(() => "submitted"), limit]);
    clearTimeout(timer);
    release();
    await Promise.all([holding, submitted]);
    expect(first).toBe("submitted");
    expect(await db.form.findFirstOrThrow({ where: { id: fx.formId } })).toMatchObject({ submissionsCount: 1 });
  });
});
