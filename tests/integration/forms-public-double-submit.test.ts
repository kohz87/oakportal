import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { submitPublicForm } from "@/server/forms/public/submit-public-form";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

let storageDir: string;
let workspaceId: string;
let formId: string;
let keys: { name: string; upload: string };

function respondent(): Ctx {
  return { userId: null, workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "Harbourline respondent", linkId: formId };
}
const png = (name: string) => ({ name, type: "image/png", bytes: makePngBytes(40, 40) });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-dbl-"));
  process.env.STORAGE_PATH = storageDir;
  const staff = await makeVaultUser("forms-dbl", [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"]]);
  workspaceId = staff.workspaceId;
  const form = await createForm(staff.ctx, { title: "Harbourline onboarding" });
  formId = form.id;
  const name = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Company name", isRequired: true });
  const upload = await addFormField(staff.ctx, { formId, type: "FILE_UPLOAD", label: "Passport scan" });
  keys = { name: name.key, upload: upload.key };
  await publishForm(staff.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

describe("M7: a new file for a question replaces the earlier one", () => {
  it("keeps one upload per draft question and submits only the latest", async () => {
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.name]: "Kopi Lane Holdings" } });
    const first = await storeFormUpload(respondent(), { formId, fieldKey: keys.upload, draftId: saved.draftId, file: png("wrong.png") });
    const second = await storeFormUpload(respondent(), { formId, fieldKey: keys.upload, draftId: saved.draftId, file: png("right.png") });
    const rows = await db.formUpload.findMany({ where: { draftId: saved.draftId } });
    expect(rows.map((row) => row.fileId)).toEqual([second.fileId]);
    expect(await db.storedFile.findFirst({ where: { id: first.fileId } })).toBeNull();
  });

  it("a file posted with the submit replaces the one kept on the draft", async () => {
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.name]: "Kopi Lane Holdings" } });
    await storeFormUpload(respondent(), { formId, fieldKey: keys.upload, draftId: saved.draftId, file: png("wrong.png") });
    const done = await submitPublicForm(respondent(), {
      formId,
      answers: { [keys.name]: "Kopi Lane Holdings" },
      uploads: [{ fieldKey: keys.upload, file: png("right.png") }],
      draftId: saved.draftId,
      contactLinkId: null,
    });
    const attached = await db.formUpload.findMany({ where: { submissionId: done.submissionId } });
    expect(attached).toHaveLength(1);
    const submission = await db.formSubmission.findFirstOrThrow({ where: { id: done.submissionId } });
    expect(JSON.stringify(submission.answers)).toContain(attached[0]!.fileId);
  });
});

describe("M8: the same post twice is stored once", () => {
  it("a repeat with the same token and no draft makes one submission", async () => {
    const input = { formId, answers: { [keys.name]: "Mei Ling Tan Consulting" }, uploads: [], draftId: null, contactLinkId: null, submitToken: "tok-no-draft" };
    const before = await db.formSubmission.count({ where: { formId } });
    const results = await Promise.all([submitPublicForm(respondent(), input), submitPublicForm(respondent(), input)]);
    expect(results[0].submissionId).toBe(results[1].submissionId);
    expect(await db.formSubmission.count({ where: { formId } })).toBe(before + 1);
    const again = await submitPublicForm(respondent(), input);
    expect(again.submissionId).toBe(results[0].submissionId);
    expect(await db.formSubmission.count({ where: { formId } })).toBe(before + 1);
  });

  it("a repeat after a draft was consumed answers with the first response", async () => {
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.name]: "Kopi Lane Holdings" } });
    const input = { formId, answers: { [keys.name]: "Kopi Lane Holdings" }, uploads: [], draftId: saved.draftId, contactLinkId: null, submitToken: "tok-draft" };
    const first = await submitPublicForm(respondent(), input);
    const second = await submitPublicForm(respondent(), input);
    expect(second.submissionId).toBe(first.submissionId);
    expect(await db.formSubmission.count({ where: { formId, id: first.submissionId } })).toBe(1);
  });
});
