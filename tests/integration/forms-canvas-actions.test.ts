import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { duplicateFormField } from "@/server/forms/duplicate-form-field";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Canvas actions on the builder: duplicate a question, add one below another, and reorder. Nothing is rendered or mailed.
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => Buffer.from("pdf"),
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;
let readerCtx: Ctx;

beforeAll(async () => {
  const ws = await makeWorkspace("forms-canvas-actions");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  const readerRole = await makeRole(ws.id, [["forms", "READ"]]);
  const readerUser = await makeUser({ name: "ZZ UX TEST Reader" });
  await makeMembership(readerUser.id, ws.id, readerRole.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  readerCtx = personCtx(readerUser.id, ws.id, readerRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string;
  inputType?: string | null;
  options?: unknown;
  validation?: unknown;
  condition?: unknown;
}

// A made-up form with the questions in the order given.
async function makeForm(title: string, rows: Row[]) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  const ids = new Map<string, string>();
  for (const [index, row] of rows.entries()) {
    const created = await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        inputType: row.inputType ?? null,
        position: index + 1,
        options: (row.options ?? { choices: [], mapTo: null, presetId: null }) as never,
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, ids };
}

const orderOf = (formId: string) => db.formField.findMany({ where: { formId }, orderBy: { position: "asc" } });
const auditCount = (formId: string, action: string) => db.auditLog.count({ where: { workspaceId, resourceId: formId, action } });

describe("builder canvas actions on questions", () => {
  it("duplicates a question directly below it with a new key, a copy label, the same options and validation, and no mapping", async () => {
    const made = await makeForm("Duplicate", [
      {
        key: "full_name",
        type: "SHORT_TEXT",
        label: "Full name",
        options: { choices: [], mapTo: "contact.fullName", presetId: null },
        validation: { maxLength: 40 },
      },
      { key: "email", type: "SHORT_TEXT", label: "Email" },
    ]);
    const original = await db.formField.findUniqueOrThrow({ where: { id: made.ids.get("full_name") ?? "" } });
    const copy = await duplicateFormField(ctx, { formId: made.formId, fieldId: original.id });

    expect(copy.key).toBe("full_name_2");
    expect(copy.label).toBe("Full name (copy)");
    expect(copy.validation).toEqual(original.validation);
    expect(copy.type).toBe("SHORT_TEXT");
    const copyOptions = copy.options as unknown as { mapTo: string | null; presetId: string | null };
    expect(copyOptions.mapTo).toBeNull();
    expect(copyOptions.presetId).toBeNull();

    const rows = await orderOf(made.formId);
    expect(rows.map((row) => row.key)).toEqual(["full_name", "full_name_2", "email"]);
    expect(rows.map((row) => row.position)).toEqual([1, 2, 3]);
    expect(rows[0].options).toEqual(original.options);
  });

  it("refuses to duplicate a repeating section's start or end marker", async () => {
    const made = await makeForm("Duplicate marker", [
      { key: "repeat_open", type: "PAGE_BREAK", label: "Repeat start", inputType: "repeat_start" },
      { key: "item_name", type: "SHORT_TEXT", label: "Item" },
      { key: "repeat_close", type: "PAGE_BREAK", label: "Repeat end", inputType: "repeat_end" },
    ]);
    await expect(duplicateFormField(ctx, { formId: made.formId, fieldId: made.ids.get("repeat_open") ?? "" })).rejects.toThrow(ValidationError);
    await expect(duplicateFormField(ctx, { formId: made.formId, fieldId: made.ids.get("repeat_close") ?? "" })).rejects.toThrow(ValidationError);
    expect(await orderOf(made.formId)).toHaveLength(3);
  });

  it("inserts a question below a chosen one at that position and moves the later ones down", async () => {
    const made = await makeForm("Insert below", [
      { key: "first", type: "SHORT_TEXT", label: "First" },
      { key: "second", type: "SHORT_TEXT", label: "Second" },
    ]);
    await addFormField(ctx, { formId: made.formId, type: "SHORT_TEXT", label: "Between", afterFieldId: made.ids.get("first") ?? "" });
    const rows = await orderOf(made.formId);
    expect(rows.map((row) => row.label)).toEqual(["First", "Between", "Second"]);
    expect(rows.map((row) => row.position)).toEqual([1, 2, 3]);
  });

  it("accepts a reorder to a full permutation and refuses a stale list", async () => {
    const made = await makeForm("Reorder", [
      { key: "alpha", type: "SHORT_TEXT", label: "Alpha" },
      { key: "beta", type: "SHORT_TEXT", label: "Beta" },
      { key: "gamma", type: "SHORT_TEXT", label: "Gamma" },
    ]);
    const ids = (keys: string[]) => keys.map((key) => made.ids.get(key) ?? "");
    await reorderFormFields(ctx, { formId: made.formId, fieldIds: ids(["gamma", "alpha", "beta"]) });
    expect((await orderOf(made.formId)).map((row) => row.key)).toEqual(["gamma", "alpha", "beta"]);
    await expect(reorderFormFields(ctx, { formId: made.formId, fieldIds: ids(["alpha", "beta"]) })).rejects.toThrow(ConflictError);
    expect((await orderOf(made.formId)).map((row) => row.key)).toEqual(["gamma", "alpha", "beta"]);
  });

  it("writes one audit entry for a duplicate and one for an insert", async () => {
    const made = await makeForm("Audit", [{ key: "solo", type: "SHORT_TEXT", label: "Solo" }]);
    const before = await auditCount(made.formId, "FORM_FIELD_ADDED");
    await duplicateFormField(ctx, { formId: made.formId, fieldId: made.ids.get("solo") ?? "" });
    expect(await auditCount(made.formId, "FORM_FIELD_ADDED")).toBe(before + 1);
    await addFormField(ctx, { formId: made.formId, type: "SHORT_TEXT", label: "Added below", afterFieldId: made.ids.get("solo") ?? "" });
    expect(await auditCount(made.formId, "FORM_FIELD_ADDED")).toBe(before + 2);
  });

  it("refuses a duplicate from a user without forms update", async () => {
    const made = await makeForm("Reader duplicate", [{ key: "solo_reader", type: "SHORT_TEXT", label: "Solo" }]);
    await expect(duplicateFormField(readerCtx, { formId: made.formId, fieldId: made.ids.get("solo_reader") ?? "" })).rejects.toThrow(PermissionError);
    expect(await orderOf(made.formId)).toHaveLength(1);
  });
});
