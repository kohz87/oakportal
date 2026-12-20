import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { createForm } from "@/server/forms/create-form";
import { saveFormField } from "@/server/forms/save-form-field";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const UPDATE: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];
const READ_ONLY: [string, PermissionAction][] = [["forms", "READ"]];

let workspaceId: string;
let ctx: Ctx;
let reader: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-field-layout");
  const writer = await makeUser({ name: "Mei Ling Tan" });
  const writerRole = await makeRole(ws.id, UPDATE);
  await makeMembership(writer.id, ws.id, writerRole.id);
  const viewer = await makeUser({ name: "Ravi Kumar" });
  const viewerRole = await makeRole(ws.id, READ_ONLY);
  await makeMembership(viewer.id, ws.id, viewerRole.id);
  workspaceId = ws.id;
  ctx = personCtx(writer.id, ws.id, writerRole.id);
  reader = personCtx(viewer.id, ws.id, viewerRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// A made-up draft form with one question and one page break, to save layout on.
async function makeForm() {
  const form = await createForm(ctx, { title: "Layout test " + randomBytes(4).toString("hex") });
  await db.form.update({ where: { id: form.id }, data: { publicId: "lay-" + randomBytes(6).toString("hex"), slug: "layout-" + randomBytes(4).toString("hex") } });
  const question = await db.formField.create({ data: { workspaceId, formId: form.id, type: "SHORT_TEXT", key: "email", label: "Email", position: 1, options: [] as never } });
  const brk = await db.formField.create({ data: { workspaceId, formId: form.id, type: "PAGE_BREAK", key: "p2", label: "About you", position: 2, options: [] as never } });
  return { formId: form.id, questionId: question.id, breakId: brk.id };
}

describe("builder: width and new row", () => {
  it("saves each of the six widths", async () => {
    const made = await makeForm();
    for (const width of [25, 33, 50, 66, 75, 100]) {
      await saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutWidth: width });
      const row = await db.formField.findUniqueOrThrow({ where: { id: made.questionId } });
      expect(row.layoutWidth).toBe(width);
    }
  });

  it("refuses a width that is not one of the six", async () => {
    const made = await makeForm();
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutWidth: 40 })).rejects.toThrow();
  });

  it("a new row adds the key beside the others and removing it keeps the rest", async () => {
    const made = await makeForm();
    await db.formField.update({ where: { id: made.questionId }, data: { validation: { maxLength: 80, choiceInlineRight: true } as never } });
    await saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutBreakBefore: true, layoutPosted: 1 });
    let row = await db.formField.findUniqueOrThrow({ where: { id: made.questionId } });
    expect(row.validation).toMatchObject({ maxLength: 80, choiceInlineRight: true, layoutBreakBefore: true });
    await saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutBreakBefore: false, layoutPosted: 1 });
    row = await db.formField.findUniqueOrThrow({ where: { id: made.questionId } });
    expect(row.validation).toMatchObject({ maxLength: 80, choiceInlineRight: true });
    expect(row.validation).not.toHaveProperty("layoutBreakBefore");
  });

  it("a save with neither layout field leaves the width and validation alone", async () => {
    const made = await makeForm();
    await db.formField.update({ where: { id: made.questionId }, data: { layoutWidth: 50, validation: { layoutBreakBefore: true } as never } });
    await saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email (work)", isRequired: false });
    const row = await db.formField.findUniqueOrThrow({ where: { id: made.questionId } });
    expect(row.layoutWidth).toBe(50);
    expect(row.validation).toMatchObject({ layoutBreakBefore: true });
  });

  it("a page break with a blank label saves blank, and a blank question label still fails", async () => {
    const made = await makeForm();
    await saveFormField(ctx, { formId: made.formId, fieldId: made.breakId, label: "", isRequired: false });
    const brk = await db.formField.findUniqueOrThrow({ where: { id: made.breakId } });
    // A blank label is stored as no label (the builder's own rule), which every reader treats as no heading.
    expect(brk.label).toBeNull();
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "", isRequired: false })).rejects.toThrow();
  });

  it("writes the audit entry", async () => {
    const made = await makeForm();
    await saveFormField(ctx, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutWidth: 75 });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "FORM_FIELD_UPDATED", resourceId: made.formId } });
    expect(audit.action).toBe("FORM_FIELD_UPDATED");
  });

  it("a user without forms:update is refused", async () => {
    const made = await makeForm();
    await expect(saveFormField(reader, { formId: made.formId, fieldId: made.questionId, label: "Email", isRequired: false, layoutWidth: 50 })).rejects.toBeInstanceOf(PermissionError);
  });
});
