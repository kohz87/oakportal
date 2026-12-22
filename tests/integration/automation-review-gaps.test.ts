import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { createAutomation } from "@/server/automations/create-automation";
import { isAiReviewOn } from "@/server/automations/is-ai-review-on";
import { updateAutomation } from "@/server/automations/update-automation";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// The form page's "AI check of answers" line, the refusal of a condition on an ID number at save, and another workspace's form id.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function fixture(label: string) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  return fx;
}

describe("is the AI check of a form on", () => {
  it("answers from forms:read alone, and only for an automation that is on", async () => {
    const fx = await fixture("au-gap-on");
    const reader = await addMember(fx.workspaceId, [["forms", "READ"]]);
    expect(await isAiReviewOn(reader.ctx, fx.formId)).toBe(false);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    expect(await isAiReviewOn(reader.ctx, fx.formId)).toBe(true);
    await db.automation.update({ where: { id: automation.id }, data: { status: "PAUSED" } });
    expect(await isAiReviewOn(reader.ctx, fx.formId)).toBe(false);
    const stranger = await addMember(fx.workspaceId, [["automations", "READ"]]);
    await expect(isAiReviewOn(stranger.ctx, fx.formId)).rejects.toThrow(PermissionError);
  });
});

describe("saving an automation", () => {
  it("refuses a condition on an ID number question", async () => {
    const fx = await fixture("au-gap-id");
    await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "nric", label: "NRIC", position: 4, options: { mapTo: "contact.idNumber" } } as never });
    const { id } = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST id rule", trigger: "FORM_SUBMITTED", formId: fx.formId });
    const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.nric", operator: "not_empty" }] }] };
    await expect(
      updateAutomation(fx.staff.ctx, { automationId: id, name: "ZZ UX TEST id rule", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions, steps: [] }),
    ).rejects.toThrow("which cannot be checked");
  });

  it("does not accept another workspace's form", async () => {
    const fx = await fixture("au-gap-own");
    const other = await fixture("au-gap-other");
    await expect(createAutomation(fx.staff.ctx, { name: "ZZ UX TEST theirs", trigger: "FORM_SUBMITTED", formId: other.formId })).rejects.toThrow(NotFoundError);
    const { id } = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST ours", trigger: "FORM_SUBMITTED", formId: fx.formId });
    await expect(
      updateAutomation(fx.staff.ctx, { automationId: id, name: "ZZ UX TEST ours", trigger: "FORM_SUBMITTED", formId: other.formId, conditions: {}, steps: [] }),
    ).rejects.toThrow(NotFoundError);
    expect((await db.automation.findFirstOrThrow({ where: { id } })).formId).toBe(fx.formId);
  });
});
