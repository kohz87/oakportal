import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { dryRunAutomation } from "@/server/automations/dry-run-automation";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// The test on a recent response: it reads the response and the saved automation, and writes nothing. The AI is mocked and must not be called.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
beforeEach(() => ai.complete.mockReset());

// Counts of every table a real run or change would write in the workspace.
async function writeCounts(workspaceId: string) {
  const [automations, events, runs, stepRuns, audit] = await Promise.all([
    db.automation.count({ where: { workspaceId } }),
    db.automationEvent.count({ where: { workspaceId } }),
    db.automationRun.count({ where: { workspaceId } }),
    db.automationStepRun.count({ where: { workspaceId } }),
    db.auditLog.count({ where: { workspaceId } }),
  ]);
  return { automations, events, runs, stepRuns, audit };
}

describe("dry run on a recent response", () => {
  it("evaluates the conditions and lists what would happen, and writes nothing", async () => {
    const fx = await makeBuilderFixture("au-dry-run");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "Mei Ling Tan" } });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await db.automation.update({
      where: { id: automation.id },
      data: { conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "equals", value: "Mei Ling Tan" }] }] } },
    });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });

    const before = await writeCounts(fx.workspaceId);
    const result = await dryRunAutomation(fx.staff.ctx, { automationId: automation.id, submissionId: response.id });
    expect(await writeCounts(fx.workspaceId)).toEqual(before);
    expect(ai.complete).not.toHaveBeenCalled();

    expect(result.conditionsMet).toBe(true);
    expect(result.rules).toEqual([{ label: "Your name is Mei Ling Tan", met: true }]);
    expect(result.wouldDo).toEqual(["AI review would read this response and write its review on it."]);
    expect(result.sentences.at(-1)).toBe("It never sends anything to the client.");
    expect(result.respondent).toBe("Mei Ling Tan");
  });

  it("says plainly what would not run when the answer does not match, and writes nothing", async () => {
    const fx = await makeBuilderFixture("au-dry-no");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "Someone Else" } });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await db.automation.update({
      where: { id: automation.id },
      data: { conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "equals", value: "Mei Ling Tan" }] }] } },
    });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    const before = await writeCounts(fx.workspaceId);
    const result = await dryRunAutomation(fx.staff.ctx, { automationId: automation.id, submissionId: response.id });
    expect(await writeCounts(fx.workspaceId)).toEqual(before);
    expect(result.conditionsMet).toBe(false);
    expect(result.wouldDo[0]).toMatch(/^Nothing would run\. Conditions not met: Your name did not match\./);
    expect(result.rules[0]!.met).toBe(false);
  });

  it("refuses a response to a different form, and a person without read permission", async () => {
    const fx = await makeBuilderFixture("au-dry-refuse");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: {} });
    const slug = "dry-other-" + Math.random().toString(36).slice(2, 8);
    const otherForm = await db.form.create({ data: { workspaceId: fx.workspaceId, title: "ZZ UX TEST other form", slug, publicId: slug, status: "PUBLISHED", settings: {} } });
    const otherResponse = await db.formSubmission.create({ data: { workspaceId: fx.workspaceId, formId: otherForm.id, answers: {} } });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await expect(dryRunAutomation(fx.staff.ctx, { automationId: automation.id, submissionId: otherResponse.id })).rejects.toThrow(ValidationError);
    const blind = await makeBuilderFixture("au-dry-blind", [["forms", "READ"]]);
    workspaces.push(blind.workspaceId);
    await expect(dryRunAutomation(blind.staff.ctx, { automationId: automation.id, submissionId: response.id })).rejects.toThrow("You do not have permission");
  });
});
