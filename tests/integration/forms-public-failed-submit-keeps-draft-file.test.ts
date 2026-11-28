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

describe("a failed submit keeps the draft's earlier file", () => {
  it("does not delete the draft file when the replacing submit fails", async () => {
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.name]: "Kopi Lane Holdings" } });
    const first = await storeFormUpload(respondent(), { formId, fieldKey: keys.upload, draftId: saved.draftId, file: png("wrong.png") });
    await expect(
      submitPublicForm(respondent(), {
        formId,
        answers: { [keys.name]: "Kopi Lane Holdings" },
        uploads: [{ fieldKey: keys.upload, file: png("right.png") }],
        draftId: saved.draftId,
        contactLinkId: "no-such-link",
      }),
    ).rejects.toThrow();
    const rows = await db.formUpload.findMany({ where: { draftId: saved.draftId } });
    expect(rows.map((row) => row.fileId)).toEqual([first.fileId]);
    expect(await db.storedFile.findFirst({ where: { id: first.fileId } })).not.toBeNull();
  });

  it("removes the replaced draft file once the submit commits", async () => {
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.name]: "Kopi Lane Holdings" } });
    const first = await storeFormUpload(respondent(), { formId, fieldKey: keys.upload, draftId: saved.draftId, file: png("wrong.png") });
    const done = await submitPublicForm(respondent(), {
      formId,
      answers: { [keys.name]: "Kopi Lane Holdings" },
      uploads: [{ fieldKey: keys.upload, file: png("right.png") }],
      draftId: saved.draftId,
      contactLinkId: null,
    });
    expect(await db.storedFile.findFirst({ where: { id: first.fileId } })).toBeNull();
    expect(await db.formUpload.count({ where: { submissionId: done.submissionId } })).toBe(1);
  });
});
