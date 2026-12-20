import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { removeFieldRule } from "@/server/forms/remove-field-rule";
import { removeFormField } from "@/server/forms/remove-form-field";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { saveFormField } from "@/server/forms/save-form-field";
import { evaluateFieldRule } from "@/server/forms/rules/evaluate-field-rule";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Show or hide rules as the Conditions tab saves them: groups, stored in Oakcloud's shape, checked against question order.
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

beforeAll(async () => {
  const ws = await makeWorkspace("forms-conditions-groups");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string;
  choices?: string[];
  condition?: unknown;
}

// A made-up form with the questions in the order given. Published when asked.
async function makeForm(title: string, rows: Row[], publish = false) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  await db.form.update({
    where: { id: form.id },
    data: {
      status: publish ? "PUBLISHED" : "DRAFT",
      publicId: "zz-" + randomBytes(6).toString("hex"),
      slug: "zz-ux-test-" + randomBytes(4).toString("hex"),
    },
  });
  const ids = new Map<string, string>();
  for (const [index, row] of rows.entries()) {
    const created = await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        position: index + 1,
        options: { choices: row.choices ?? [], mapTo: null, presetId: null } as never,
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, ids };
}

const fieldOf = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });
const orderOf = (formId: string) => db.formField.findMany({ where: { formId }, orderBy: { position: "asc" }, select: { id: true, key: true } });

const GROUPS_RULE = {
  logic: "or",
  rules: [
    {
      logic: "and",
      rules: [
        { fieldKey: "services", operator: "equals", value: "Payroll" },
        { fieldKey: "note", operator: "is_empty" },
      ],
    },
    { logic: "and", rules: [{ fieldKey: "company_type", operator: "not_equals", value: "Private" }] },
  ],
};

describe("saving show or hide rules made of groups", () => {
  it("saves a two-group rule and reads back the same Oakcloud shape", async () => {
    const made = await makeForm("Two groups", [
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type", choices: ["Private", "Public"] },
      { key: "services", type: "MULTIPLE_CHOICE", label: "Services", choices: ["Payroll", "Tax"] },
      { key: "note", type: "SHORT_TEXT", label: "Note" },
      { key: "extra", type: "SHORT_TEXT", label: "Extra" },
    ]);
    const fieldId = made.ids.get("extra") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Extra", isRequired: false, condition: GROUPS_RULE });
    expect((await fieldOf(fieldId)).condition).toEqual(GROUPS_RULE);
  });

  it("stores a lone equals on a single-choice question as the simple shape with the choice's value", async () => {
    const made = await makeForm("Simple equals", [
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type", choices: ["Private", "Public"] },
      { key: "private_detail", type: "SHORT_TEXT", label: "Private detail" },
    ]);
    const fieldId = made.ids.get("private_detail") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Private detail",
      isRequired: false,
      condition: { fieldKey: "company_type", equals: "Private" },
    });
    expect((await fieldOf(fieldId)).condition).toEqual({ fieldKey: "company_type", equals: "Private" });
  });

  it("keeps an equals inside a two-rule group as equals on a multiple-choice question", async () => {
    const rule = {
      logic: "and",
      rules: [
        { fieldKey: "services", operator: "equals", value: "Payroll" },
        { fieldKey: "note", operator: "not_empty" },
      ],
    };
    const made = await makeForm("Equals kept", [
      { key: "services", type: "MULTIPLE_CHOICE", label: "Services", choices: ["Payroll", "Tax"] },
      { key: "note", type: "SHORT_TEXT", label: "Note" },
      { key: "bureau", type: "SHORT_TEXT", label: "Bureau" },
    ]);
    const fieldId = made.ids.get("bureau") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Bureau", isRequired: false, condition: rule });
    const stored = (await fieldOf(fieldId)).condition as { rules: { operator: string }[] };
    expect(stored).toEqual(rule);
    expect(stored.rules[0].operator).toBe("equals");
  });

  it("refuses a reorder that puts a question above the one its group rule reads (regression)", async () => {
    const made = await makeForm("Order group", [
      { key: "source", type: "SHORT_TEXT", label: "Source" },
      {
        key: "lead",
        type: "SHORT_TEXT",
        label: "Lead",
        condition: { logic: "and", rules: [{ fieldKey: "source", operator: "not_empty" }, { fieldKey: "source", operator: "equals", value: "yes" }] },
      },
    ]);
    const before = await orderOf(made.formId);
    await expect(reorderFormFields(ctx, { formId: made.formId, fieldIds: [made.ids.get("lead") ?? "", made.ids.get("source") ?? ""] })).rejects.toThrow(
      ValidationError,
    );
    expect(await orderOf(made.formId)).toEqual(before);
  });

  it("allows a reorder for a form that was already out of order for a different question", async () => {
    const made = await makeForm("Order already wrong", [
      { key: "lead", type: "SHORT_TEXT", label: "Lead", condition: { logic: "and", rules: [{ fieldKey: "later", operator: "not_empty" }] } },
      { key: "mid", type: "SHORT_TEXT", label: "Middle" },
      { key: "later", type: "SHORT_TEXT", label: "Later" },
      { key: "plain", type: "SHORT_TEXT", label: "Plain" },
    ]);
    const ids = ["lead", "mid", "plain", "later"].map((key) => made.ids.get(key) ?? "");
    await reorderFormFields(ctx, { formId: made.formId, fieldIds: ids });
    expect((await orderOf(made.formId)).map((row) => row.key)).toEqual(["lead", "mid", "plain", "later"]);
  });

  it("refuses to remove a question that a group rule reads", async () => {
    const made = await makeForm("Remove read", [
      { key: "source", type: "SHORT_TEXT", label: "Source" },
      { key: "lead", type: "SHORT_TEXT", label: "Lead", condition: { logic: "and", rules: [{ fieldKey: "source", operator: "not_empty" }] } },
    ]);
    await expect(removeFormField(ctx, { formId: made.formId, fieldId: made.ids.get("source") ?? "" })).rejects.toThrow(ValidationError);
    expect((await fieldOf(made.ids.get("source") ?? "")).key).toBe("source");
  });

  it("refuses to overwrite an uneditable nested rule without Replace, and Remove rule still clears it", async () => {
    const nested = {
      logic: "and",
      rules: [
        { fieldKey: "source", operator: "equals", value: "yes" },
        { logic: "or", rules: [{ fieldKey: "source", operator: "not_empty" }] },
      ],
    };
    const made = await makeForm("Uneditable nested", [
      { key: "source", type: "SHORT_TEXT", label: "Source" },
      { key: "lead", type: "SHORT_TEXT", label: "Lead", condition: nested },
    ]);
    const fieldId = made.ids.get("lead") ?? "";
    await expect(
      saveFormField(ctx, { formId: made.formId, fieldId, label: "Lead", isRequired: false, condition: { fieldKey: "source", equals: "yes" } }),
    ).rejects.toThrow(ValidationError);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId, label: "Lead", isRequired: false, condition: null })).rejects.toThrow(ValidationError);
    expect((await fieldOf(fieldId)).condition).toEqual(nested);

    await removeFieldRule(ctx, { formId: made.formId, fieldId });
    expect((await fieldOf(fieldId)).condition).toBeNull();
  });

  it("replaces an editable group rule with a plain save and no Replace step", async () => {
    const made = await makeForm("Editable replace", [
      { key: "services", type: "MULTIPLE_CHOICE", label: "Services", choices: ["Payroll", "Tax"] },
      { key: "note", type: "SHORT_TEXT", label: "Note" },
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type", choices: ["Private", "Public"] },
      {
        key: "bureau",
        type: "SHORT_TEXT",
        label: "Bureau",
        condition: { logic: "and", rules: [{ fieldKey: "services", operator: "contains", value: "Payroll" }, { fieldKey: "note", operator: "not_empty" }] },
      },
    ]);
    const fieldId = made.ids.get("bureau") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Bureau", isRequired: false, condition: GROUPS_RULE });
    expect((await fieldOf(fieldId)).condition).toEqual(GROUPS_RULE);
  });

  it("evaluates a saved rule as shown or hidden for three answer sets", async () => {
    const made = await makeForm("Evaluate saved", [
      { key: "services", type: "MULTIPLE_CHOICE", label: "Services", choices: ["Payroll", "Tax"] },
      { key: "note", type: "SHORT_TEXT", label: "Note" },
      { key: "extra", type: "SHORT_TEXT", label: "Extra" },
    ]);
    const rule = { logic: "or", rules: [{ logic: "and", rules: [{ fieldKey: "services", operator: "contains", value: "Payroll" }] }, { fieldKey: "note", operator: "not_empty" }] };
    const fieldId = made.ids.get("extra") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Extra", isRequired: false, condition: rule });
    const stored = (await fieldOf(fieldId)).condition;
    const fields = [{ key: "services" }, { key: "note" }, { key: "extra" }];
    expect(evaluateFieldRule(stored, { services: ["Payroll"], note: "" }, fields)).toBe(true);
    expect(evaluateFieldRule(stored, { services: ["Tax"], note: "hello" }, fields)).toBe(true);
    expect(evaluateFieldRule(stored, { services: ["Tax"], note: "" }, fields)).toBe(false);
  });

  it("still refuses to publish a form with a group rule that points at a missing question", async () => {
    const made = await makeForm("Publish missing", [
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type", choices: ["Private", "Public"] },
      {
        key: "note",
        type: "SHORT_TEXT",
        label: "Note",
        condition: { logic: "and", rules: [{ fieldKey: "no_such_question", operator: "not_empty" }] },
      },
    ]);
    await expect(publishForm(ctx, made.formId)).rejects.toThrow(/cannot check/);
    expect((await db.form.findUniqueOrThrow({ where: { id: made.formId } })).status).toBe("DRAFT");
  });
});
