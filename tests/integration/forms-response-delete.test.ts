import "./load-test-env";
import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { getSubmission } from "@/server/forms/get-submission";
import { deleteResponse } from "@/server/forms/responses/delete-response";
import { deleteResponseAttachment } from "@/server/forms/responses/delete-response-attachment";
import { deleteResponses } from "@/server/forms/responses/delete-responses";
import { listResponseHistory } from "@/server/forms/responses/list-response-history";
import { listSubmissions } from "@/server/forms/list-submissions";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let updater: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-resp-del-"));
  process.env.STORAGE_PATH = storageDir;
  fx = await makeResponseFixture("forms-delete");
  updater = await makeVaultUser("forms-delete-update", [["forms", "READ"], ["forms", "UPDATE"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, updater.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

// A response with n uploaded files whose bytes are really in storage.
async function responseWithFiles(count: number, answerAsUploadId = false) {
  const stored: Awaited<ReturnType<typeof storeFile>>[] = [];
  for (let n = 0; n < count; n++) stored.push(await storeFile(fx.staff.ctx, { name: "scan-" + n + ".png", mimeType: "image/png", bytes: makePngBytes(8, 8) }));
  const response = await fx.addResponse({ answers: {} });
  const uploads: Awaited<ReturnType<typeof db.formUpload.create>>[] = [];
  for (const file of stored) {
    uploads.push(await db.formUpload.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, submissionId: response.id, fieldKey: "passport", fileId: file.id } }));
  }
  const ids = uploads.map((upload, index) => (answerAsUploadId ? upload.id : stored[index]!.id));
  await db.formSubmission.update({ where: { id: response.id }, data: { answers: { passport: ids } } });
  await db.form.update({ where: { id: fx.formId }, data: { submissionsCount: { increment: 1 } } });
  return { response, stored, uploads };
}
const exists = (key: string) => access(join(storageDir, key)).then(() => true, () => false);
const count = async () => (await db.form.findFirstOrThrow({ where: { id: fx.formId } })).submissionsCount;

describe("delete a response", () => {
  it("marks it deleted, removes its files and bytes, lowers the count and audits the reason", async () => {
    const { response, stored } = await responseWithFiles(2);
    const before = await count();
    const done = await deleteResponse(fx.staff.ctx, { formId: fx.formId, submissionId: response.id, reason: "Duplicate of another response" });
    expect(done.filesRemoved).toBe(2);
    expect((await db.formSubmission.findFirstOrThrow({ where: { id: response.id } })).deletedAt).not.toBeNull();
    expect(await db.formUpload.count({ where: { submissionId: response.id } })).toBe(0);
    expect(await db.storedFile.count({ where: { id: { in: stored.map((file) => file.id) } } })).toBe(0);
    for (const file of stored) expect(await exists(file.storageKey)).toBe(false);
    expect(await count()).toBe(before - 1);
    const audit = await db.auditLog.findFirstOrThrow({ where: { resourceId: response.id, action: "FORM_RESPONSE_DELETED" } });
    expect(audit.after).toEqual({ reason: "Duplicate of another response", files: 2 });
    // It no longer shows in the list or the detail, but its history stays readable.
    expect((await listSubmissions(fx.staff.ctx, { formId: fx.formId })).rows.some((row) => row.id === response.id)).toBe(false);
    await expect(getSubmission(fx.staff.ctx, { formId: fx.formId, submissionId: response.id })).rejects.toThrow(NotFoundError);
    expect((await listResponseHistory(fx.staff.ctx, { formId: fx.formId, submissionId: response.id })).entries.map((row) => row.summary)).toContain("Deleted a form response and its files");
  });

  it("needs a reason, the delete permission and a person, and a second delete does not lower the count again", async () => {
    const { response } = await responseWithFiles(0);
    const ref = { formId: fx.formId, submissionId: response.id };
    await expect(deleteResponse(fx.staff.ctx, { ...ref, reason: "" })).rejects.toThrow();
    await expect(deleteResponse(fx.staff.ctx, { ...ref, reason: "ab" })).rejects.toThrow();
    await expect(deleteResponse(updater.ctx, { ...ref, reason: "Not allowed to" })).rejects.toThrow(PermissionError);
    await expect(deleteResponse({ ...fx.staff.ctx, actor: "agent" }, { ...ref, reason: "An agent tried" })).rejects.toThrow(PermissionError);
    const before = await count();
    await deleteResponse(fx.staff.ctx, { ...ref, reason: "Entered by mistake" });
    await expect(deleteResponse(fx.staff.ctx, { ...ref, reason: "Entered by mistake" })).rejects.toThrow(NotFoundError);
    expect(await count()).toBe(before - 1);
  });

  it("stops at a file that cannot be removed, leaves the response, and says which files were already removed", async () => {
    const { response, stored } = await responseWithFiles(2);
    // The second file is recorded on a storage provider this install does not run, so its bytes cannot be removed.
    await db.storedFile.update({ where: { id: stored[1]!.id }, data: { provider: "elsewhere" } });
    const before = await count();
    const attempt = deleteResponse(fx.staff.ctx, { formId: fx.formId, submissionId: response.id, reason: "Clearing old data" });
    await expect(attempt).rejects.toThrow(ConflictError);
    await expect(attempt).rejects.toThrow(/Removed 1 of 2 files/);
    expect((await db.formSubmission.findFirstOrThrow({ where: { id: response.id } })).deletedAt).toBeNull();
    expect(await count()).toBe(before);
    expect(await exists(stored[0]!.storageKey)).toBe(false);
    expect(await exists(stored[1]!.storageKey)).toBe(true);
    // The file that did go is on record, though the response stays.
    expect(await db.auditLog.count({ where: { resourceId: response.id, action: "FORM_RESPONSE_FILES_REMOVED" } })).toBe(1);
    // Once the provider problem is gone, a retry finishes the job (the first file is already gone and counts as removed).
    await db.storedFile.update({ where: { id: stored[1]!.id }, data: { provider: "local" } });
    const providerId = (await db.storedFile.findFirstOrThrow({ where: { id: stored[0]!.id } })).provider;
    await db.storedFile.update({ where: { id: stored[1]!.id }, data: { provider: providerId } });
    const retried = await deleteResponse(fx.staff.ctx, { formId: fx.formId, submissionId: response.id, reason: "Clearing old data" });
    expect(retried.filesRemoved).toBe(2);
    expect(await exists(stored[1]!.storageKey)).toBe(false);
  });

  it("deletes several at once and reports the one it could not", async () => {
    const a = await responseWithFiles(1);
    const b = await responseWithFiles(0);
    const result = await deleteResponses(fx.staff.ctx, { formId: fx.formId, submissionIds: [a.response.id, "no-such-response", b.response.id], reason: "Clearing old data" });
    expect(result.deleted).toBe(2);
    expect(result.failed).toEqual([{ id: "no-such-response", message: expect.any(String) }]);
    expect((await db.formSubmission.findFirstOrThrow({ where: { id: b.response.id } })).deletedAt).not.toBeNull();
    await expect(deleteResponses(updater.ctx, { formId: fx.formId, submissionIds: [a.response.id], reason: "Not allowed to" })).rejects.toThrow(PermissionError);
  });
});

describe("delete one attachment", () => {
  it("removes the file and its mention in a new-style answer, leaves the others, and audits the reason", async () => {
    const { response, stored, uploads } = await responseWithFiles(2);
    await deleteResponseAttachment(fx.staff.ctx, { formId: fx.formId, submissionId: response.id, uploadId: uploads[0]!.id, reason: "Wrong person's file" });
    expect(await exists(stored[0]!.storageKey)).toBe(false);
    expect(await exists(stored[1]!.storageKey)).toBe(true);
    const row = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(row.answers).toEqual({ passport: [stored[1]!.id] });
    expect(row.deletedAt).toBeNull();
    const audit = await db.auditLog.findFirstOrThrow({ where: { resourceId: response.id, action: "FORM_RESPONSE_ATTACHMENT_DELETED" } });
    expect(audit.after).toMatchObject({ uploadId: uploads[0]!.id, reason: "Wrong person's file" });
    const detail = await getSubmission(fx.staff.ctx, { formId: fx.formId, submissionId: response.id });
    expect(detail.files.map((file) => file.uploadId)).toEqual([uploads[1]!.id]);
  });

  it("also removes an imported-style answer that names the upload id", async () => {
    const { response, uploads } = await responseWithFiles(2, true);
    await deleteResponseAttachment(fx.staff.ctx, { formId: fx.formId, submissionId: response.id, uploadId: uploads[1]!.id, reason: "Sent in error" });
    const row = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(row.answers).toEqual({ passport: [uploads[0]!.id] });
  });

  it("needs a reason and the delete permission, and the file must belong to that response", async () => {
    const a = await responseWithFiles(1);
    const b = await responseWithFiles(1);
    const ref = { formId: fx.formId, submissionId: a.response.id, uploadId: a.uploads[0]!.id };
    await expect(deleteResponseAttachment(fx.staff.ctx, { ...ref, reason: "" })).rejects.toThrow();
    await expect(deleteResponseAttachment(updater.ctx, { ...ref, reason: "Not allowed to" })).rejects.toThrow(PermissionError);
    await expect(deleteResponseAttachment(fx.staff.ctx, { ...ref, uploadId: b.uploads[0]!.id, reason: "Wrong response" })).rejects.toThrow(NotFoundError);
  });
});
