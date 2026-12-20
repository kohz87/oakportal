import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { saveFormField } from "@/server/forms/save-form-field";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Made-up form "ZZ UX TEST rules builder": saves rules and input types through the builder's service.
let workspaceId: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let formId: string;
let plainId: string;
let dateId: string;
let dateKey: string;

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  staff = await makeVaultUser("forms-rules-builder", GRANTS);
  workspaceId = staff.workspaceId;
  const form = await createForm(staff.ctx, { title: "ZZ UX TEST rules builder" });
  formId = form.id;
  const plain = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Nickname", isRequired: false });
  plainId = plain.id;
  const visit = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Visit date", isRequired: false });
  dateId = visit.id;
  dateKey = visit.key;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// The stored validation of a question, as it is in the database.
async function storedValidation(id: string): Promise<Record<string, unknown> | null> {
  const row = await db.formField.findUniqueOrThrow({ where: { id }, select: { validation: true } });
  return row.validation as Record<string, unknown> | null;
}

describe("builder saves of rules and input types", () => {
  it("writes Oakcloud key names exactly", async () => {
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { minLength: 3, startsWith: "AB" } });
    expect(await storedValidation(plainId)).toEqual({ minLength: 3, startsWith: "AB" });
  });

  it("keeps the keys the save does not touch, and clears a key set to null", async () => {
    await db.formField.update({
      where: { id: plainId },
      data: { validation: { minLength: 3, startsWith: "AB", tooltipEnabled: true, uploadFileNameTemplate: "{key}" } as object },
    });
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { startsWith: null } });
    expect(await storedValidation(plainId)).toEqual({ minLength: 3, tooltipEnabled: true, uploadFileNameTemplate: "{key}" });
  });

  it("leaves the stored rules byte-equal when no rules are sent", async () => {
    const before = JSON.stringify(await storedValidation(plainId));
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname (edited)", isRequired: false });
    expect(JSON.stringify(await storedValidation(plainId))).toBe(before);
  });

  it("keeps the rules when the input type changes", async () => {
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, inputType: "email" });
    expect(await storedValidation(plainId)).toMatchObject({ minLength: 3, tooltipEnabled: true });
  });

  it("refuses a minimum length above the maximum", async () => {
    await expect(
      saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { minLength: 9, maxLength: 4 } }),
    ).rejects.toThrow(ValidationError);
  });

  it("refuses an earliest date after the latest", async () => {
    await expect(
      saveFormField(staff.ctx, { formId, fieldId: dateId, label: "Visit date", isRequired: false, inputType: "date", rules: { minDate: "2027-02-01", maxDate: "2027-01-01" } }),
    ).rejects.toThrow(ValidationError);
  });

  it("refuses an offset with no date question, and a date that depends on itself", async () => {
    await expect(
      saveFormField(staff.ctx, { formId, fieldId: dateId, label: "Visit date", isRequired: false, inputType: "date", rules: { minDateOffsetDays: 3 } }),
    ).rejects.toThrow(ValidationError);
    await expect(
      saveFormField(staff.ctx, { formId, fieldId: dateId, label: "Visit date", isRequired: false, inputType: "date", rules: { minDateFieldKey: dateKey } }),
    ).rejects.toThrow(ValidationError);
  });

  it("refuses an upload size of 30 MB and an input type on a question that is not short text", async () => {
    await expect(saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { maxFileSizeMb: 30 } })).rejects.toThrow(ValidationError);
    await expect(saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, inputType: "list" })).rejects.toThrow(ValidationError);
  });

  it("writes one audit entry that says the rules changed, and a plain label save keeps the older wording", async () => {
    const count = () => db.auditLog.count({ where: { workspaceId, action: "FORM_FIELD_UPDATED", resourceId: formId } });
    const before = await count();
    const label = (await db.formField.findUniqueOrThrow({ where: { id: plainId } })).label ?? "";
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label, isRequired: false, rules: { maxLength: 40 } });
    expect(await count()).toBe(before + 1);
    const last = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "FORM_FIELD_UPDATED", resourceId: formId }, orderBy: { at: "desc" } });
    expect(last.summary).toContain("Changed the rules of a question on");
    await saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname again", isRequired: false });
    const next = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "FORM_FIELD_UPDATED", resourceId: formId }, orderBy: { at: "desc" } });
    expect(next.summary).toContain("Updated a question on");
  });

  it("refuses a person without the forms update permission, and writes nothing", async () => {
    const reader = await makeVaultUser("forms-rules-builder-read", [["forms", "READ"]]);
    const before = JSON.stringify(await storedValidation(plainId));
    await expect(saveFormField({ ...reader.ctx, workspaceId }, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { maxLength: 5 } })).rejects.toThrow(PermissionError);
    expect(JSON.stringify(await storedValidation(plainId))).toBe(before);
    await deleteTestWorkspace(db, reader.workspaceId);
  });

  it("refuses an answer type on a long text question and on an imported list question", async () => {
    const long = await addFormField(staff.ctx, { formId, type: "LONG_TEXT", label: "Story", isRequired: false });
    await expect(saveFormField(staff.ctx, { formId, fieldId: long.id, label: "Story", isRequired: false, inputType: "email" })).rejects.toThrow(ValidationError);
    const list = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Holdings", isRequired: false });
    await db.formField.update({ where: { id: list.id }, data: { inputType: "shareholding_list" } });
    await expect(saveFormField(staff.ctx, { formId, fieldId: list.id, label: "Holdings", isRequired: false, inputType: "number" })).rejects.toThrow(ValidationError);
    expect((await db.formField.findUniqueOrThrow({ where: { id: list.id } })).inputType).toBe("shareholding_list");
  });

  it("does not blame a save for an imported value it did not change", async () => {
    await db.formField.update({ where: { id: plainId }, data: { validation: { minLength: 10, maxLength: 4 } as object } });
    await expect(saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { startsWith: "Z" } })).resolves.toBeDefined();
    await expect(saveFormField(staff.ctx, { formId, fieldId: plainId, label: "Nickname", isRequired: false, rules: { maxLength: 3 } })).rejects.toThrow(ValidationError);
  });
});
