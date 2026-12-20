import "./load-test-env";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { createForm } from "@/server/forms/create-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { saveFormField } from "@/server/forms/save-form-field";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Question panel saves: the Setup tab patch, key rename, type change and the summary switch. No PDF or mail is sent here.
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
  const ws = await makeWorkspace("forms-setup-save");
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
  label: string | null;
  isRequired?: boolean;
  inputType?: string | null;
  subtext?: string | null;
  placeholder?: string | null;
  choices?: string[];
  options?: unknown;
  validation?: unknown;
  condition?: unknown;
}

// A made-up form with the questions in the order given. Settings are written as stored when given. Published when asked.
async function makeForm(title: string, rows: Row[], options: { settings?: unknown; publish?: boolean } = {}) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  await db.form.update({
    where: { id: form.id },
    data: {
      status: options.publish ? "PUBLISHED" : "DRAFT",
      publicId: "zz-" + randomBytes(6).toString("hex"),
      slug: "zz-ux-test-" + randomBytes(4).toString("hex"),
      ...(options.settings === undefined ? {} : { settings: options.settings as never }),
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
        isRequired: row.isRequired ?? false,
        position: index + 1,
        inputType: row.inputType ?? null,
        subtext: row.subtext ?? null,
        placeholder: row.placeholder ?? null,
        options: (row.options ?? { choices: row.choices ?? [], mapTo: null, presetId: null }) as never,
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, ids };
}

const fieldOf = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });
const formOf = (id: string) => db.form.findUniqueOrThrow({ where: { id } });
const auditCount = (formId: string, action: string) => db.auditLog.count({ where: { workspaceId, resourceId: formId, action } });
const allAudits = (formId: string) => db.auditLog.count({ where: { workspaceId, resourceId: formId } });

describe("saving a question's setup from the builder panel", () => {
  it("writes the hint, placeholder, hide label and read only columns with one audit entry", async () => {
    const made = await makeForm("Setup columns", [{ key: "full_name", type: "SHORT_TEXT", label: "Full name" }]);
    const fieldId = made.ids.get("full_name") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Full name",
      isRequired: false,
      setupPatch: { subtext: "As written on the document", placeholder: "Type here", hideLabel: true, isReadOnly: true },
    });
    const field = await fieldOf(fieldId);
    expect(field.subtext).toBe("As written on the document");
    expect(field.placeholder).toBe("Type here");
    expect(field.hideLabel).toBe(true);
    expect(field.isReadOnly).toBe(true);
    expect(await auditCount(made.formId, "FORM_FIELD_UPDATED")).toBe(1);
  });

  it("accepts a label of 600 characters (regression for the old 200 cap)", async () => {
    const made = await makeForm("Long label", [{ key: "long_label", type: "SHORT_TEXT", label: "Short" }]);
    const fieldId = made.ids.get("long_label") ?? "";
    const label = "L".repeat(600);
    await saveFormField(ctx, { formId: made.formId, fieldId, label, isRequired: false });
    expect((await fieldOf(fieldId)).label).toBe(label);
  });

  it("keeps maxLength and repeatMinItems in validation when the tooltip is switched on (regression)", async () => {
    const made = await makeForm("Validation patch", [
      { key: "notes", type: "SHORT_TEXT", label: "Notes", validation: { maxLength: 5, repeatMinItems: 2 } },
    ]);
    const fieldId = made.ids.get("notes") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Notes",
      isRequired: false,
      setupPatch: { tooltipEnabled: true, tooltipMode: "hover" },
    });
    expect((await fieldOf(fieldId)).validation).toMatchObject({ maxLength: 5, repeatMinItems: 2, tooltipEnabled: true });
  });

  it("writes nothing when the setup patch changes nothing: the field's updatedAt and audit stay", async () => {
    const made = await makeForm("Setup unchanged", [
      { key: "work_email", type: "SHORT_TEXT", label: "Work email", placeholder: "name@example.test" },
    ]);
    const fieldId = made.ids.get("work_email") ?? "";
    const before = await fieldOf(fieldId);
    const auditsBefore = await allAudits(made.formId);
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Work email",
      isRequired: false,
      setupPatch: { placeholder: "name@example.test" },
    });
    const after = await fieldOf(fieldId);
    expect(after.placeholder).toBe(before.placeholder);
    expect(after.updatedAt).toEqual(before.updatedAt);
    expect(await allAudits(made.formId)).toBe(auditsBefore);
  });

  it("stores the text block body sanitised, with no script left in it", async () => {
    const made = await makeForm("Info body", [{ key: "intro_text", type: "PARAGRAPH", label: null, inputType: "info_text" }]);
    const fieldId = made.ids.get("intro_text") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Intro",
      isRequired: false,
      setupPatch: { info: { body: "<p>Hello there</p><script>alert(1)</script>" } },
    });
    const subtext = (await fieldOf(fieldId)).subtext ?? "";
    expect(subtext).toContain("Hello there");
    expect(subtext).not.toContain("<script");
    expect(subtext).not.toContain("alert(1)");
  });

  it("keeps the stored value of each FAQ item when its header is edited", async () => {
    const made = await makeForm("FAQ values", [
      {
        key: "faq_block",
        type: "PARAGRAPH",
        label: "Common questions",
        inputType: "info_faq",
        options: [{ label: "Old question", value: "faq-kept", bodyHtml: "<p>Old answer</p>" }],
      },
    ]);
    const fieldId = made.ids.get("faq_block") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Common questions",
      isRequired: false,
      setupPatch: {
        info: {
          faqItems: [
            { id: "faq-kept", header: "Changed question", bodyHtml: "<p>New answer</p>" },
            { id: "faq-new", header: "Second question", bodyHtml: "<p>More</p>" },
          ],
        },
      },
    });
    const options = (await fieldOf(fieldId)).options as unknown as { label: string; value: string }[];
    expect(options).toHaveLength(2);
    expect(options[0]).toMatchObject({ label: "Changed question", value: "faq-kept" });
  });

  it("refuses an image address that is not https (javascript: link)", async () => {
    const made = await makeForm("Info image", [{ key: "logo_image", type: "PARAGRAPH", label: null, inputType: "info_image" }]);
    const fieldId = made.ids.get("logo_image") ?? "";
    await expect(
      saveFormField(ctx, {
        formId: made.formId,
        fieldId,
        label: "Logo",
        isRequired: false,
        setupPatch: { info: { url: "javascript:alert(1)" } },
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("renames a key on a form with no responses and rewrites every reference in one save", async () => {
    const made = await makeForm(
      "Key rename",
      [
        { key: "company_name", type: "SHORT_TEXT", label: "Company name" },
        { key: "reason", type: "SHORT_TEXT", label: "Reason", condition: { fieldKey: "company_name", operator: "not_empty" } },
        {
          key: "pick",
          type: "DROPDOWN",
          label: "Pick",
          options: [{ label: "Yes", value: "Yes", condition: { fieldKey: "company_name", operator: "not_empty" } }],
        },
        { key: "visit_date", type: "SHORT_TEXT", label: "Visit date", validation: { minDateFieldKey: "company_name" } },
      ],
      {
        settings: {
          responseTable: { summaryFieldKeys: ["company_name"], columnOrder: ["company_name", "reason"] },
          fileNaming: { pdfTemplate: "[form_title]-[company_name]" },
        },
      },
    );
    const fieldId = made.ids.get("company_name") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Company name", isRequired: false, setupPatch: { key: "legal_name" } });

    expect((await fieldOf(fieldId)).key).toBe("legal_name");
    expect((await fieldOf(made.ids.get("reason") ?? "")).condition).toEqual({ fieldKey: "legal_name", operator: "not_empty" });
    const pick = (await fieldOf(made.ids.get("pick") ?? "")).options as unknown as { condition: { fieldKey: string } }[];
    expect(pick[0].condition.fieldKey).toBe("legal_name");
    expect((await fieldOf(made.ids.get("visit_date") ?? "")).validation).toMatchObject({ minDateFieldKey: "legal_name" });

    const settings = (await formOf(made.formId)).settings as Record<string, unknown>;
    expect(settings.responseTable).toEqual({ summaryFieldKeys: ["legal_name"], columnOrder: ["legal_name", "reason"] });
    expect(settings.fileNaming).toEqual({ pdfTemplate: "[form_title]-[legal_name]" });
    expect(await auditCount(made.formId, "FORM_FIELD_UPDATED")).toBe(1);
  });

  it("refuses a key rename once a response exists, and changes nothing", async () => {
    const made = await makeForm("Rename with response", [
      { key: "company_name", type: "SHORT_TEXT", label: "Company name" },
      { key: "reason", type: "SHORT_TEXT", label: "Reason", condition: { fieldKey: "company_name", operator: "not_empty" } },
    ]);
    await db.formSubmission.create({
      data: { workspaceId, formId: made.formId, status: "COMPLETED", answers: { company_name: "ZZ UX TEST Co" }, submittedAt: new Date() },
    });
    const fieldId = made.ids.get("company_name") ?? "";
    await expect(
      saveFormField(ctx, { formId: made.formId, fieldId, label: "Company name", isRequired: false, setupPatch: { key: "legal_name" } }),
    ).rejects.toThrow(/Answers are already stored under this key/);
    expect((await fieldOf(fieldId)).key).toBe("company_name");
    expect((await fieldOf(made.ids.get("reason") ?? "")).condition).toEqual({ fieldKey: "company_name", operator: "not_empty" });
  });

  it("refuses a key rename once a saved draft exists, and changes nothing", async () => {
    const made = await makeForm("Rename with draft", [{ key: "company_name", type: "SHORT_TEXT", label: "Company name" }], { publish: true });
    await saveFormDraft(ctx, { formId: made.formId, answers: { company_name: "ZZ UX TEST Draft" } });
    const fieldId = made.ids.get("company_name") ?? "";
    await expect(
      saveFormField(ctx, { formId: made.formId, fieldId, label: "Company name", isRequired: false, setupPatch: { key: "legal_name" } }),
    ).rejects.toThrow(/Answers are already stored under this key/);
    expect((await fieldOf(fieldId)).key).toBe("company_name");
  });

  it("refuses a key rename to a key another question already uses", async () => {
    const made = await makeForm("Rename clash", [
      { key: "company_name", type: "SHORT_TEXT", label: "Company name" },
      { key: "reason", type: "SHORT_TEXT", label: "Reason" },
    ]);
    const fieldId = made.ids.get("company_name") ?? "";
    await expect(
      saveFormField(ctx, { formId: made.formId, fieldId, label: "Company name", isRequired: false, setupPatch: { key: "reason" } }),
    ).rejects.toThrow(ValidationError);
    expect((await fieldOf(fieldId)).key).toBe("company_name");
  });

  it("changes a short text question to long text, refuses a file upload, and refuses single to multiple with a response", async () => {
    const made = await makeForm("Type change", [
      { key: "notes", type: "SHORT_TEXT", label: "Notes" },
      { key: "docs", type: "SHORT_TEXT", label: "Documents" },
    ]);
    const notesId = made.ids.get("notes") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId: notesId, label: "Notes", isRequired: false, setupPatch: { type: "LONG_TEXT" } });
    expect((await fieldOf(notesId)).type).toBe("LONG_TEXT");
    await expect(
      saveFormField(ctx, { formId: made.formId, fieldId: made.ids.get("docs") ?? "", label: "Documents", isRequired: false, setupPatch: { type: "FILE_UPLOAD" } }),
    ).rejects.toThrow(ValidationError);

    const choice = await makeForm("Type change answers", [
      { key: "size", type: "SINGLE_CHOICE", label: "Size", choices: ["Small", "Medium"] },
    ]);
    await db.formSubmission.create({
      data: { workspaceId, formId: choice.formId, status: "COMPLETED", answers: { size: "Small" }, submittedAt: new Date() },
    });
    await expect(
      saveFormField(ctx, { formId: choice.formId, fieldId: choice.ids.get("size") ?? "", label: "Size", isRequired: false, setupPatch: { type: "MULTIPLE_CHOICE" } }),
    ).rejects.toThrow(ValidationError);
    expect((await fieldOf(choice.ids.get("size") ?? "")).type).toBe("SINGLE_CHOICE");
  });

  it("adds the question at the end of the response list columns when show on summary is on, and keeps the stored order", async () => {
    const made = await makeForm(
      "Summary switch",
      [
        { key: "a_key", type: "SHORT_TEXT", label: "First" },
        { key: "b_key", type: "SHORT_TEXT", label: "Second" },
      ],
      { settings: { responseTable: { columnOrder: ["a_key", "b_key"], summaryFieldKeys: ["b_key"] } } },
    );
    await saveFormField(ctx, { formId: made.formId, fieldId: made.ids.get("a_key") ?? "", label: "First", isRequired: false, setupPatch: { showOnSummary: true } });
    const responseTable = ((await formOf(made.formId)).settings as Record<string, unknown>).responseTable as Record<string, unknown>;
    expect(responseTable.summaryFieldKeys).toEqual(["b_key", "a_key"]);
    expect(responseTable.columnOrder).toEqual(["a_key", "b_key"]);
  });

  it("keeps the validation, options and info type of an imported question when only its label changes", async () => {
    const validation = { legacyUnknownKey: "keep me", maxLength: 5 };
    const options = [{ label: "Kept", value: "kept" }];
    const made = await makeForm("Imported question", [
      { key: "section_head", type: "PARAGRAPH", label: "Section", inputType: "info_heading_2", subtext: "Hint text", validation, options },
    ]);
    const fieldId = made.ids.get("section_head") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Section heading", isRequired: false, setupPatch: {} });
    const field = await fieldOf(fieldId);
    // The database stores objects with their keys in its own order, so the values are compared, not the text.
    expect(field.validation).toEqual(validation);
    expect(field.options).toEqual(options);
    expect(field.inputType).toBe("info_heading_2");
    expect(field.label).toBe("Section heading");
  });

  it("refuses a save from a user without forms update", async () => {
    const made = await makeForm("Reader save", [{ key: "name_field", type: "SHORT_TEXT", label: "Name" }]);
    await expect(
      saveFormField(readerCtx, { formId: made.formId, fieldId: made.ids.get("name_field") ?? "", label: "Name", isRequired: false, setupPatch: { hideLabel: true } }),
    ).rejects.toThrow(PermissionError);
    expect((await fieldOf(made.ids.get("name_field") ?? "")).hideLabel).toBe(false);
  });
});
