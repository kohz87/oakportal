import "./load-test-env";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { saveFormField } from "@/server/forms/save-form-field";
import { saveOptionPreset } from "@/server/forms/save-option-preset";
import { getForm } from "@/server/forms/get-form";
import { ConflictError } from "@/lib/errors";
import { archiveForm } from "@/server/forms/archive-form";
import { createForm } from "@/server/forms/create-form";
import { listFormCompletion } from "@/server/forms/list-form-completion";
import { listSubmissions } from "@/server/forms/list-submissions";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { setFieldMapping } from "@/server/forms/set-field-mapping";
import { saveFormSettings } from "@/server/forms/save-form-settings";
import { updateFormSettings } from "@/server/forms/update-form-settings";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;
let readerCtx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const ws = await makeWorkspace("forms-names-settings");
  const role = await makeRole(ws.id, GRANTS);
  const readRole = await makeRole(ws.id, [["forms", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const reader = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  await makeMembership(reader.id, ws.id, readRole.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  readerCtx = personCtx(reader.id, ws.id, readRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("form names are unique", () => {
  it("refuses a second form with the same name, in any case, archived forms included", async () => {
    const first = await createForm(ctx, { title: "Annual return declaration" });
    await expect(createForm(ctx, { title: "annual RETURN declaration" })).rejects.toThrow(ValidationError);
    await archiveForm(ctx, first.id);
    await expect(createForm(ctx, { title: "Annual return declaration" })).rejects.toThrow(/already exists/);
  });

  it("refuses a rename to another form's name but allows saving a form under its own name", async () => {
    const one = await createForm(ctx, { title: "Director details" });
    const two = await createForm(ctx, { title: "Shareholder details" });
    await expect(updateFormSettings(ctx, { formId: two.id, title: "director DETAILS", description: null, tags: [] })).rejects.toThrow(/already exists/);
    const kept = await updateFormSettings(ctx, { formId: one.id, title: "Director details", description: "Yearly", tags: ["kyc"] });
    expect(kept.tags).toEqual(["kyc"]);
  });

  it("lets a form that already shares a name with another still change its tags", async () => {
    const twin = await db.form.create({ data: { workspaceId, title: "Shareholder details", slug: "shareholder-details-twin", publicId: "twin-" + workspaceId.slice(-8), status: "DRAFT" } });
    const updated = await updateFormSettings(ctx, { formId: twin.id, title: "Shareholder details", description: null, tags: ["twin"] });
    expect(updated.tags).toEqual(["twin"]);
  });
});

describe("save and come back switch", () => {
  it("changes only that setting and is audited", async () => {
    const form = await createForm(ctx, { title: "Switch form" });
    await db.form.update({ where: { id: form.id }, data: { settings: { acceptingResponses: false, closesAt: "2030-01-01T00:00:00.000Z" } } });
    await saveFormSettings(ctx, { formId: form.id, patch: { saveAndContinue: false } });
    const after = readFormSettings((await db.form.findUniqueOrThrow({ where: { id: form.id } })).settings);
    expect(after.saveAndContinue).toBe(false);
    expect(after.acceptingResponses).toBe(false);
    expect(after.closesAt?.getUTCFullYear()).toBe(2030);
    await saveFormSettings(ctx, { formId: form.id, patch: { saveAndContinue: true } });
    expect(readFormSettings((await db.form.findUniqueOrThrow({ where: { id: form.id } })).settings).saveAndContinue).toBe(true);
    const audit = await db.auditLog.findMany({ where: { workspaceId, resourceId: form.id, action: "FORM_UPDATED" } });
    expect(audit).toHaveLength(2);
  });

  it("keeps an imported drafts.enabled in step with the switch", async () => {
    const form = await createForm(ctx, { title: "Switch import form" });
    await db.form.update({ where: { id: form.id }, data: { settings: { drafts: { enabled: true, autoDeleteDays: 21 } } } });
    await saveFormSettings(ctx, { formId: form.id, patch: { saveAndContinue: false } });
    const stored = (await db.form.findUniqueOrThrow({ where: { id: form.id } })).settings as Record<string, unknown>;
    expect(stored.saveAndContinue).toBe(false);
    expect(stored.drafts).toEqual({ enabled: false, autoDeleteDays: 21 });
  });

  it("needs the forms update permission", async () => {
    const form = await createForm(ctx, { title: "Switch form 2" });
    await expect(saveFormSettings(readerCtx, { formId: form.id, patch: { saveAndContinue: false } })).rejects.toThrow(PermissionError);
  });
});

describe("completion against link views", () => {
  it("measures finished responses against everyone who opened the link", async () => {
    const form = await createForm(ctx, { title: "Completion form" });
    await db.form.update({ where: { id: form.id }, data: { status: "PUBLISHED", viewsCount: 385, submissionsCount: 1 } });
    const completion = await listFormCompletion(ctx);
    expect(completion.get(form.id)).toBe(0);
    await db.form.update({ where: { id: form.id }, data: { viewsCount: 2, submissionsCount: 1 } });
    expect((await listFormCompletion(ctx)).get(form.id)).toBe(50);
  });
});

describe("the company on a response", () => {
  it("shows the company the respondent typed while the response is not linked", async () => {
    const form = await createForm(ctx, { title: "Company answer form" });
    const field = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company name" });
    await setFieldMapping(ctx, { formId: form.id, fieldId: field.id, mapTo: "company.name" });
    await db.formSubmission.create({ data: { workspaceId, formId: form.id, respondentName: "Mei Ling Tan", answers: { [field.key]: " Kopi Lane Holdings Pte. Ltd. " } } });
    await db.formSubmission.create({ data: { workspaceId, formId: form.id, respondentName: "No Company", answers: {} } });
    const { rows } = await listSubmissions(ctx, { formId: form.id });
    expect(rows.find((row) => row.respondentName === "Mei Ling Tan")?.givenCompanyName).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(rows.find((row) => row.respondentName === "No Company")?.givenCompanyName).toBeNull();
    expect(rows.every((row) => row.companyName === null)).toBe(true);
    // The response can be found by the typed company name.
    expect((await listSubmissions(ctx, { formId: form.id, q: "kopi lane" })).rows).toHaveLength(1);
  });
});

describe("names are compared exactly and take turns", () => {
  it("treats A_B and AxB as different names", async () => {
    await createForm(ctx, { title: "Form A_B" });
    const other = await createForm(ctx, { title: "Form AxB" });
    expect(other.title).toBe("Form AxB");
    await expect(createForm(ctx, { title: "form a_b" })).rejects.toThrow(/already exists/);
  });

  it("lets only one of two saves of the same new name through", async () => {
    const results = await Promise.allSettled([createForm(ctx, { title: "Race form" }), createForm(ctx, { title: "race FORM" })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await db.form.count({ where: { workspaceId, title: { in: ["Race form", "race FORM"] } } })).toBe(1);
  });
});

describe("saving the whole question panel", () => {
  async function twoQuestions(title: string) {
    const form = await createForm(ctx, { title });
    const first = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company name" });
    const second = await addFormField(ctx, { formId: form.id, type: "SINGLE_CHOICE", label: "Kind", choices: ["One", "Two"] });
    return { form, first, second };
  }
  const reload = async (formId: string, fieldId: string) => (await getForm(ctx, formId)).fields.find((field) => field.id === fieldId)!;

  it("saves wording, mapping and option list together", async () => {
    const { form, first, second } = await twoQuestions("Panel form one");
    const preset = await saveOptionPreset(ctx, { name: "Kinds of panel", options: ["Alpha", "Beta", "Gamma"] });
    await saveFormField(ctx, { formId: form.id, fieldId: first.id, label: "Name of company", isRequired: true, mapTo: "company.name" });
    await saveFormField(ctx, { formId: form.id, fieldId: second.id, label: "Which kind", isRequired: false, choices: ["Ignored", "Typed"], presetId: preset.id });
    const a = await reload(form.id, first.id);
    const b = await reload(form.id, second.id);
    expect(a.label).toBe("Name of company");
    expect(a.isRequired).toBe(true);
    expect(JSON.stringify(a.options)).toContain("company.name");
    expect(b.label).toBe("Which kind");
    // A chosen list is linked (the column), not copied: the question holds no choices of its own.
    expect(b.optionPresetId).toBe(preset.id);
    expect(JSON.stringify(b.options)).not.toContain("Gamma");
    expect(JSON.stringify(b.options)).not.toContain("Ignored");
    const [resolved] = await resolvePresetOptions(ctx, [b]);
    expect(JSON.stringify(resolved!.options)).toContain("Gamma");
  });

  it("leaves the question exactly as it was when any rule fails", async () => {
    const { form, first, second } = await twoQuestions("Panel form two");
    await saveFormField(ctx, { formId: form.id, fieldId: first.id, label: "Company name", isRequired: false, mapTo: "company.name" });
    const before = await reload(form.id, second.id);
    // The mapping is taken by the first question, so the new label and choices must not be written either.
    await expect(saveFormField(ctx, { formId: form.id, fieldId: second.id, label: "Changed label", isRequired: true, choices: ["X", "Y"], mapTo: "company.name" })).rejects.toThrow(ConflictError);
    // Too few choices.
    await expect(saveFormField(ctx, { formId: form.id, fieldId: second.id, label: "Changed label", isRequired: true, choices: ["Only"] })).rejects.toThrow(ValidationError);
    // A mapping that does not suit the question type.
    await expect(saveFormField(ctx, { formId: form.id, fieldId: second.id, label: "Changed label", isRequired: true, mapTo: "contact.idNumber" })).rejects.toThrow(ValidationError);
    const after = await reload(form.id, second.id);
    expect(after.label).toBe(before.label);
    expect(after.isRequired).toBe(before.isRequired);
    expect(JSON.stringify(after.options)).toBe(JSON.stringify(before.options));
  });

  it("needs the forms update permission", async () => {
    const { form, first } = await twoQuestions("Panel form three");
    await expect(saveFormField(readerCtx, { formId: form.id, fieldId: first.id, label: "x", isRequired: false })).rejects.toThrow(PermissionError);
  });
});

describe("a form that does not let people save and come back", () => {
  it("refuses a deliberate save but keeps what was typed after a failed submit or an upload", async () => {
    const form = await createForm(ctx, { title: "No save form" });
    const field = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Full name" });
    await publishForm(ctx, form.id);
    const respondent = makeFormPublicCtx(workspaceId, form.id);
    await saveFormDraft(respondent, { formId: form.id, answers: { [field.key]: "Mei Ling Tan" } });
    await saveFormSettings(ctx, { formId: form.id, patch: { saveAndContinue: false } });
    await expect(saveFormDraft(respondent, { formId: form.id, answers: { [field.key]: "Mei Ling Tan" } })).rejects.toThrow(ConflictError);
    const kept = await saveFormDraft(respondent, { formId: form.id, answers: { [field.key]: "Mei Ling Tan" }, recovery: true });
    expect(kept.draftId).toBeTruthy();
  });
});
