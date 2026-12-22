import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { archiveAutomation } from "@/server/automations/archive-automation";
import { dismissStepRun } from "@/server/automations/dismiss-step-run";
import { dryRunAutomation } from "@/server/automations/dry-run-automation";
import { enableAutomation } from "@/server/automations/enable-automation";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { listRecentResponses } from "@/server/automations/list-recent-responses";
import { pauseAutomation } from "@/server/automations/pause-automation";
import { rerunAiReview } from "@/server/automations/rerun-ai-review";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { updateAutomation } from "@/server/automations/update-automation";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";

// Who may see and do what: forms:read guards response data, each action needs its permission, and another workspace's ids are not found.
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// A workspace with a response, and one run of an enabled automation whose step needs attention.
async function makeStuckRun(label: string) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: { name: "Mei Ling Tan" } });
  const made = await makeRunWithSteps({
    workspaceId: fx.workspaceId,
    ownerId: fx.staff.userId,
    formId: fx.formId,
    subjectId: response.id,
    runStatus: "NEEDS_ATTENTION",
    steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }],
  });
  await db.automationRun.update({
    where: { id: made.runId },
    data: {
      facts: { "answer.name": "Mei Ling Tan" },
      definition: { revision: 1, conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "equals", value: "Mei Ling Tan" }] }] }, steps: [], skipReason: null },
    },
  });
  return { fx, response, ...made };
}

describe("form response data needs forms:read", () => {
  it("refuses the recent responses and the test, and leaves the run's answers out, until forms:read is given", async () => {
    const { fx, response, automationId, runId } = await makeStuckRun("au-perm-read");
    const onlyAutomations = await addMember(fx.workspaceId, [["automations", "READ"]]);
    await expect(listRecentResponses(onlyAutomations.ctx, fx.formId)).rejects.toThrow(PermissionError);
    await expect(dryRunAutomation(onlyAutomations.ctx, { automationId, submissionId: response.id })).rejects.toThrow(PermissionError);
    const hidden = await getAutomationRun(onlyAutomations.ctx, { runId });
    expect([hidden.facts, hidden.rules, hidden.responseHref]).toEqual([[], [], null]);

    const both = await addMember(fx.workspaceId, [["automations", "READ"], ["forms", "READ"]]);
    expect(await listRecentResponses(both.ctx, fx.formId)).toHaveLength(1);
    expect((await dryRunAutomation(both.ctx, { automationId, submissionId: response.id })).respondent).toBe("Mei Ling Tan");
    const shown = await getAutomationRun(both.ctx, { runId });
    expect(shown.facts).toEqual([{ label: "Your name", value: "Mei Ling Tan" }]);
    expect(shown.rules).toEqual([{ label: "Your name is Mei Ling Tan", met: true }]);
    expect(shown.responseHref).toBe("/documents/forms/" + fx.formId + "/responses/" + response.id);
  });
});

describe("each action refuses a member of the same workspace without its permission", () => {
  it("refuses pause, retry, dismiss, turn-on, archive and re-run", async () => {
    const { fx, response, automationId, stepIds } = await makeStuckRun("au-perm-actions");
    const without = (resource: string, action: string) =>
      addMember(fx.workspaceId, AUTOMATION_GRANTS.filter(([r, a]) => r !== resource || a !== action));
    const noApprove = await without("automations", "APPROVE");
    const noDelete = await without("automations", "DELETE");
    const noFormsUpdate = await without("forms", "UPDATE");
    await expect(pauseAutomation(noApprove.ctx, { automationId })).rejects.toThrow(PermissionError);
    await expect(enableAutomation(noApprove.ctx, { automationId })).rejects.toThrow(PermissionError);
    await expect(retryStepRun(noApprove.ctx, { stepRunId: stepIds[0] })).rejects.toThrow(PermissionError);
    await expect(dismissStepRun(noApprove.ctx, { stepRunId: stepIds[0], note: "ZZ UX TEST" })).rejects.toThrow(PermissionError);
    await expect(rerunAiReview(noApprove.ctx, { submissionId: response.id })).rejects.toThrow(PermissionError);
    await expect(rerunAiReview(noFormsUpdate.ctx, { submissionId: response.id })).rejects.toThrow(PermissionError);
    await expect(archiveAutomation(noDelete.ctx, { automationId })).rejects.toThrow(PermissionError);
    expect((await db.automation.findFirstOrThrow({ where: { id: automationId } })).status).toBe("ENABLED");
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: stepIds[0] } })).status).toBe("NEEDS_ATTENTION");
  });
});

describe("another workspace", () => {
  it("finds none of this workspace's ids, and changes nothing", async () => {
    const { fx, response, automationId, runId, stepIds } = await makeStuckRun("au-cross-a");
    const other = await makeBuilderFixture("au-cross-b");
    workspaces.push(other.workspaceId);
    const snapshot = async () => ({
      automation: await db.automation.findFirstOrThrow({ where: { id: automationId } }),
      step: await db.automationStepRun.findFirstOrThrow({ where: { id: stepIds[0] } }),
      run: await db.automationRun.findFirstOrThrow({ where: { id: runId } }),
      events: await db.automationEvent.count({ where: { workspaceId: fx.workspaceId } }),
      audit: await db.auditLog.count({ where: { workspaceId: fx.workspaceId } }),
    });
    const before = await snapshot();
    const ctx = other.staff.ctx;
    const draft = { automationId, name: "ZZ UX TEST taken", trigger: "FORM_SUBMITTED", formId: other.formId, conditions: {}, steps: [] };
    await expect(updateAutomation(ctx, draft)).rejects.toThrow(NotFoundError);
    await expect(enableAutomation(ctx, { automationId })).rejects.toThrow(NotFoundError);
    await expect(archiveAutomation(ctx, { automationId })).rejects.toThrow(NotFoundError);
    await expect(retryStepRun(ctx, { stepRunId: stepIds[0] })).rejects.toThrow(NotFoundError);
    await expect(dismissStepRun(ctx, { stepRunId: stepIds[0], note: "ZZ UX TEST" })).rejects.toThrow(NotFoundError);
    await expect(getAutomationRun(ctx, { runId })).rejects.toThrow(NotFoundError);
    await expect(dryRunAutomation(ctx, { automationId, submissionId: response.id })).rejects.toThrow(NotFoundError);
    await expect(rerunAiReview(ctx, { submissionId: response.id })).rejects.toThrow(NotFoundError);
    expect(await snapshot()).toEqual(before);
  });
});
