import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import { answersFromFormData } from "@/server/forms/public/answers-from-form-data";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { submitPublicForm } from "@/server/forms/public/submit-public-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
let workspaceId: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let formId: string;
let nameKey: string;
let snapshotKey: string;
let shareClassKey: string;
let sourceKey: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-readonly-"));
  process.env.STORAGE_PATH = storageDir;
  staff = await makeVaultUser("forms-readonly", [
    ["forms", "READ"],
    ["forms", "CREATE"],
    ["forms", "UPDATE"],
  ]);
  workspaceId = staff.workspaceId;
  const form = await createForm(staff.ctx, { title: "Kopi Lane declaration" });
  formId = form.id;
  const name = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Your name", isRequired: true });
  const snapshot = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Record snapshot", isRequired: true });
  const shareClass = await addFormField(staff.ctx, { formId, type: "DROPDOWN", label: "Share class", isRequired: true, choices: ["Ordinary", "Preference"] });
  const source = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Source", isRequired: true });
  nameKey = name.key;
  snapshotKey = snapshot.key;
  shareClassKey = shareClass.key;
  sourceKey = source.key;
  // The staff side never sets these, so the test makes the questions read-only and hidden directly.
  await db.formField.update({ where: { id: snapshot.id }, data: { isReadOnly: true } });
  await db.formField.update({ where: { id: shareClass.id }, data: { isReadOnly: true } });
  await db.formField.update({ where: { id: source.id }, data: { type: "HIDDEN" } });
  await publishForm(staff.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

function respondentCtx(): Ctx {
  return makeFormPublicCtx(workspaceId, formId);
}

describe("required questions a client cannot fill", () => {
  it("does not mark a read-only or hidden question as required", async () => {
    const fields = await loadFormFields(respondentCtx(), formId);
    const byKey = new Map(fields.map((field) => [field.key, field]));
    expect(byKey.get(snapshotKey)?.isRequired).toBe(false);
    expect(byKey.get(shareClassKey)?.isRequired).toBe(false);
    expect(byKey.get(sourceKey)?.isRequired).toBe(false);
    expect(byKey.get(nameKey)?.isRequired).toBe(true);
  });

  it("lets a client finish when only the fillable question is answered", async () => {
    const fields = await loadFormFields(respondentCtx(), formId);
    const fd = new FormData();
    fd.set(answerInputName(nameKey), "Mei Ling Tan");
    const answers = answersFromFormData(fd, fields);
    const result = await submitPublicForm(respondentCtx(), { formId, answers, uploads: [], draftId: null, contactLinkId: null });
    expect(result.submissionId).toEqual(expect.any(String));
  });

  it("still asks for the fillable required question", async () => {
    const fields = await loadFormFields(respondentCtx(), formId);
    const answers = answersFromFormData(new FormData(), fields);
    const attempt = submitPublicForm(respondentCtx(), { formId, answers, uploads: [], draftId: null, contactLinkId: null });
    await expect(attempt).rejects.toThrow(ValidationError);
    const error = await attempt.catch((err: unknown) => err);
    expect(Object.keys((error as ValidationError).fieldErrors)).toEqual([nameKey]);
  });

  it("accepts a read-only question with a prefilled value and stores it", async () => {
    const answers = { [nameKey]: "Mei Ling Tan", [snapshotKey]: "As at 1 Dec 2026", [shareClassKey]: "Preference" };
    const result = await submitFormAnswers(respondentCtx(), { formId, answers });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: result.submissionId } });
    expect(row.answers).toMatchObject({ [nameKey]: "Mei Ling Tan", [snapshotKey]: "As at 1 Dec 2026", [shareClassKey]: "Preference" });
  });

  it("does not block a client on a read-only question with a value that is not a listed choice, and stores no value for it", async () => {
    const answers = { [nameKey]: "Mei Ling Tan", [shareClassKey]: "Founder" };
    const result = await submitFormAnswers(respondentCtx(), { formId, answers });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: result.submissionId } });
    expect(row.answers).not.toHaveProperty([shareClassKey]);
  });

  it("keeps a read-only prefilled value across a draft save and a later submit", async () => {
    const saved = await saveFormDraft(respondentCtx(), { formId, answers: { [nameKey]: "Mei Ling Tan", [snapshotKey]: "Prefilled" }, recovery: true });
    await saveFormDraft(respondentCtx(), { formId, draftToken: saved.token, answers: { [nameKey]: "Mei Ling Tan" } });
    const draft = await db.formDraft.findUniqueOrThrow({ where: { id: saved.draftId } });
    expect(draft.answers).toMatchObject({ [snapshotKey]: "Prefilled" });

    const fd = new FormData();
    fd.set(answerInputName(nameKey), "Mei Ling Tan");
    const fields = await loadFormFields(respondentCtx(), formId);
    const result = await submitPublicForm(respondentCtx(), {
      formId,
      answers: answersFromFormData(fd, fields),
      uploads: [],
      draftId: saved.draftId,
      contactLinkId: null,
    });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: result.submissionId } });
    expect(row.answers).toMatchObject({ [snapshotKey]: "Prefilled" });
  });

  it("keeps a prefilled read-only answer when the question also has a default, and fills the default only where nothing was kept", async () => {
    await db.formField.updateMany({ where: { formId, key: snapshotKey }, data: { validation: { defaultValue: "Default snapshot" } } });
    await db.formField.updateMany({ where: { formId, key: sourceKey }, data: { validation: { defaultValue: "Default source" } } });
    const saved = await saveFormDraft(respondentCtx(), { formId, answers: { [nameKey]: "Mei Ling Tan", [snapshotKey]: "Prefilled" }, recovery: true });
    const draft = await db.formDraft.findUniqueOrThrow({ where: { id: saved.draftId } });
    expect(draft.answers).toMatchObject({ [snapshotKey]: "Prefilled" });

    const fd = new FormData();
    fd.set(answerInputName(nameKey), "Mei Ling Tan");
    const fields = await loadFormFields(respondentCtx(), formId);
    const result = await submitPublicForm(respondentCtx(), { formId, answers: answersFromFormData(fd, fields), uploads: [], draftId: saved.draftId, contactLinkId: null });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: result.submissionId } });
    expect(row.answers).toMatchObject({ [snapshotKey]: "Prefilled", [sourceKey]: "Default source" });

    const fresh = await submitPublicForm(respondentCtx(), { formId, answers: answersFromFormData(fd, fields), uploads: [], draftId: null, contactLinkId: null });
    const freshRow = await db.formSubmission.findUniqueOrThrow({ where: { id: fresh.submissionId } });
    expect(freshRow.answers).toMatchObject({ [snapshotKey]: "Default snapshot", [sourceKey]: "Default source" });
  });

  it("treats a question that depends on a hidden default as shown, when saving a draft and when submitting", async () => {
    const extra = await db.formField.create({
      data: { workspaceId, formId, key: "extra_detail", type: "SHORT_TEXT", label: "Extra detail", isRequired: true, position: 99, condition: { fieldKey: sourceKey, equals: "Default source" } },
    });
    // A real post: the hidden question has no box, so it comes through as a blank answer.
    const posted = new FormData();
    posted.set(answerInputName(nameKey), "Mei Ling Tan");
    posted.set(answerInputName("extra_detail"), "Typed detail");
    const postedFields = await loadFormFields(respondentCtx(), formId);
    const saved = await saveFormDraft(respondentCtx(), { formId, answers: answersFromFormData(posted, postedFields), recovery: true });
    const draft = await db.formDraft.findUniqueOrThrow({ where: { id: saved.draftId } });
    expect(draft.answers).toMatchObject({ extra_detail: "Typed detail" });

    const fields = await loadFormFields(respondentCtx(), formId);
    const missing = new FormData();
    missing.set(answerInputName(nameKey), "Mei Ling Tan");
    const attempt = submitPublicForm(respondentCtx(), { formId, answers: answersFromFormData(missing, fields), uploads: [], draftId: null, contactLinkId: null });
    await expect(attempt).rejects.toThrow(ValidationError);
    expect(Object.keys(((await attempt.catch((err: unknown) => err)) as ValidationError).fieldErrors)).toEqual(["extra_detail"]);
    await db.formField.delete({ where: { id: extra.id } });
  });
});
