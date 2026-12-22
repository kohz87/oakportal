import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countRunsNeedingAttention } from "@/server/automations/count-runs-needing-attention";
import { findAiReviewAutomation } from "@/server/automations/find-ai-review-automation";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { listAutomationRuns } from "@/server/automations/list-automation-runs";
import { listFormQuestions } from "@/server/automations/list-form-questions";
import { listRecentResponses } from "@/server/automations/list-recent-responses";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { PermissionError } from "@/lib/errors";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeMembership } from "./helpers/make-membership";
import { personCtx } from "./helpers/person-ctx";

// The read services: runs (with masked facts and errors), the nav count, the AI review lookup, the picker lists. Reads only.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("automation reads", () => {
  it("filters the run history by outcome, and shows the run with masked facts and errors", async () => {
    const fx = await makeBuilderFixture("au-read-runs");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "Mei Ling Tan" } });
    const done = await makeRunWithSteps({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, formId: fx.formId, subjectId: response.id, runStatus: "SUCCEEDED", steps: [{ position: 0, actionType: "AI_REVIEW", status: "SUCCEEDED" }] });
    const stuck = await makeRunWithSteps({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      formId: fx.formId,
      subjectId: response.id,
      runStatus: "NEEDS_ATTENTION",
      steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION", lastError: "The reply named NRIC S1234567D." }],
    });
    const all = await listAutomationRuns(fx.staff.ctx, { automationId: done.automationId });
    expect(all.map((run) => run.outcome.label).sort()).toEqual(["Done"]);
    const attentionRuns = await listAutomationRuns(fx.staff.ctx, { automationId: stuck.automationId, outcome: "attention" });
    expect(attentionRuns).toHaveLength(1);
    expect(attentionRuns[0]!.outcome.label).toBe("Needs attention");

    await retryStepRun(fx.staff.ctx, { stepRunId: stuck.stepIds[0] });
    const detail = await getAutomationRun(fx.staff.ctx, { runId: stuck.runId });
    expect(detail.steps[0]).toMatchObject({ actionLabel: "AI review", status: "PENDING" });
    expect(detail.audit.map((row) => row.summary)).toContain("Retry asked for a step in automation " + detail.automationName);
    expect(JSON.stringify(detail)).not.toContain("S1234567D");
    expect(detail.event.actorName).toBeTruthy();
  });

  it("counts runs needing attention for the nav badge, and shows nothing to a person who cannot read automations", async () => {
    const fx = await makeBuilderFixture("au-read-badge");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    await makeRunWithSteps({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, formId: fx.formId, subjectId: response.id, runStatus: "NEEDS_ATTENTION", steps: [{ position: 0, actionType: "AI_REVIEW", status: "NEEDS_ATTENTION" }] });
    expect(await countRunsNeedingAttention(fx.staff.ctx)).toBe(1);
    const role = await makeRole(fx.workspaceId, [["forms", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, fx.workspaceId, role.id);
    expect(await countRunsNeedingAttention(personCtx(user.id, fx.workspaceId, role.id))).toBe(0);
  });

  it("finds the AI review automation for a form, and refuses the lists to a person who cannot read automations", async () => {
    const fx = await makeBuilderFixture("au-read-ai");
    workspaces.push(fx.workspaceId);
    const automation = await db.automation.create({
      data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST ai lookup", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions: {}, status: "ENABLED", enabledAt: new Date(0), ownerUserId: fx.staff.userId, createdById: fx.staff.userId },
    });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    expect(await findAiReviewAutomation(fx.staff.ctx, fx.formId)).toEqual({ id: automation.id, name: "ZZ UX TEST ai lookup" });

    const response = await fx.addResponse({ answers: {}, respondentName: "S1234567D Tan" });
    const recent = await listRecentResponses(fx.staff.ctx, fx.formId);
    expect(recent.find((row) => row.id === response.id)?.label).not.toContain("S1234567D");
    await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "nric", label: "NRIC number", position: 9 } });
    const questions = await listFormQuestions(fx.staff.ctx, fx.formId);
    expect(questions.find((question) => question.key === "nric")).toEqual({ key: "nric", label: "NRIC number", isIdNumber: true });
    expect(questions.find((question) => question.key === "name")).toMatchObject({ isIdNumber: false });

    const role = await makeRole(fx.workspaceId, [["forms", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, fx.workspaceId, role.id);
    await expect(listRecentResponses(personCtx(user.id, fx.workspaceId, role.id), fx.formId)).rejects.toThrow(PermissionError);
  });
});
