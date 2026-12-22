import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { findEnableProblems } from "@/server/automations/find-enable-problems";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { uniqueSuffix } from "./helpers/unique-suffix";
import { personCtx } from "./helpers/person-ctx";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeMembership } from "./helpers/make-membership";

// Each reason an automation cannot be turned on, in plain words, and that a ready one has none.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});


async function addStep(workspaceId: string, automationId: string, position: number, actionType: "AI_REVIEW" | "HAND_TO_SCORE", config: object = {}) {
  await db.automationStep.create({ data: { workspaceId, automationId, position, actionType, config } });
}

describe("find enable problems", () => {
  it("has no problems for a form automation with an AI review step", async () => {
    const fx = await makeBuilderFixture("au-p-ready");
    workspaces.push(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await addStep(fx.workspaceId, automation.id, 0, "AI_REVIEW");
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual([]);
  });

  it("lists a missing form, a form in the bin, and no steps", async () => {
    const fx = await makeBuilderFixture("au-p-form");
    workspaces.push(fx.workspaceId);
    const noForm = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", status: "DRAFT" });
    expect(await findEnableProblems(fx.staff.ctx, noForm.id)).toEqual(["Choose the form this automation is for.", "Add at least one step."]);
    const bin = await db.form.create({ data: { workspaceId: fx.workspaceId, title: "ZZ UX TEST bin", slug: "bin-" + uniqueSuffix(), publicId: "bin-" + uniqueSuffix(), status: "PUBLISHED", settings: {}, deletedAt: new Date() } });
    const inBin = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: bin.id, status: "DRAFT" });
    expect(await findEnableProblems(fx.staff.ctx, inBin.id)).toContain("The form is no longer there. Choose another form.");
  });

  it("lists unreadable conditions, a question no longer on the form, and an ID number question", async () => {
    const fx = await makeBuilderFixture("au-p-conditions");
    workspaces.push(fx.workspaceId);
    await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "nric", label: "NRIC number", position: 9 } });
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await addStep(fx.workspaceId, automation.id, 0, "AI_REVIEW");
    await db.automation.update({ where: { id: automation.id }, data: { conditions: { groups: "broken" } } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual(["The conditions cannot be read. Edit them and save again."]);
    await db.automation.update({ where: { id: automation.id }, data: { conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.gone", operator: "not_empty" }] }] } } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual(['A condition uses a question that is no longer on the form ("gone"). Remove it.']);
    await db.automation.update({ where: { id: automation.id }, data: { conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.nric", operator: "not_empty" }] }] } } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual([
      'A condition checks an ID number ("NRIC number"), which cannot be checked. Remove that condition.',
    ]);
  });

  it("lists a Score step that is not complete, settings that are not valid, and a second AI review step", async () => {
    const fx = await makeBuilderFixture("au-p-steps");
    workspaces.push(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await addStep(fx.workspaceId, automation.id, 0, "HAND_TO_SCORE");
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toContain("The Score step is not complete. Choose what to hand to Score, and say what Score should do.");
    await db.automationStep.deleteMany({ where: { automationId: automation.id } });
    await addStep(fx.workspaceId, automation.id, 0, "AI_REVIEW", { surprise: true });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toContain("The AI review settings are not valid. Edit the step and save again.");
    await db.automationStep.deleteMany({ where: { automationId: automation.id } });
    await addStep(fx.workspaceId, automation.id, 0, "AI_REVIEW");
    await addStep(fx.workspaceId, automation.id, 1, "AI_REVIEW");
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toContain("An automation can have one AI review step. Remove the extra one.");
  });

  it("names the other automation when it already runs AI review on this form", async () => {
    const fx = await makeBuilderFixture("au-p-rival");
    workspaces.push(fx.workspaceId);
    const rival = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await addStep(fx.workspaceId, rival.id, 0, "AI_REVIEW");
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await addStep(fx.workspaceId, automation.id, 0, "AI_REVIEW");
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toContain(
      "Another automation already runs AI review on this form: " + rival.name + ". Turn that one off first.",
    );
  });

  it("lists a missing AI connector, and the permission the person lacks", async () => {
    const noConnector = await makeBuilderFixture("au-p-connector", undefined, false);
    workspaces.push(noConnector.workspaceId);
    const automation = await makeAutomation({ workspaceId: noConnector.workspaceId, ownerId: noConnector.staff.userId, trigger: "FORM_SUBMITTED", formId: noConnector.formId, status: "DRAFT" });
    await addStep(noConnector.workspaceId, automation.id, 0, "AI_REVIEW");
    expect(await findEnableProblems(noConnector.staff.ctx, automation.id)).toEqual(["No AI connector is set up yet. Add one in Setup › Connectors."]);

    const fx = await makeBuilderFixture("au-p-perm");
    workspaces.push(fx.workspaceId);
    const permAutomation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await addStep(fx.workspaceId, permAutomation.id, 0, "AI_REVIEW");
    const role = await makeRole(fx.workspaceId, [["automations", "READ"], ["automations", "APPROVE"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, fx.workspaceId, role.id);
    expect(await findEnableProblems(personCtx(user.id, fx.workspaceId, role.id), permAutomation.id)).toContain(
      "You need permission to change forms to turn on AI review.",
    );
  });

  it("refuses an archived automation", async () => {
    const fx = await makeBuilderFixture("au-p-archived");
    workspaces.push(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "ARCHIVED" });
    await db.automation.update({ where: { id: automation.id }, data: { deletedAt: new Date() } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual(["This automation is archived. Make a new one instead."]);
  });

  it("checks a new-company automation: no form, and only conditions on the company's own details", async () => {
    const fx = await makeResponseFixture("au-p-trigger");
    workspaces.push(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "COMPANY_CREATED", status: "DRAFT" });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual(["Add at least one step."]);
    const conditions = (fieldKey: string, value: string) => ({ groups: [{ logic: "and", rules: [{ fieldKey, operator: "equals", value }] }] });
    await db.automation.update({ where: { id: automation.id }, data: { conditions: conditions("company.status", "NOT_A_STATUS") } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toContain("A condition does not fit a new company. Remove it, or choose a company type, status or risk rating.");
    await db.automation.update({ where: { id: automation.id }, data: { conditions: conditions("company.status", "LIVE") } });
    expect(await findEnableProblems(fx.staff.ctx, automation.id)).toEqual(["Add at least one step."]);
  });
});
