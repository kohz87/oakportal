import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as auditModule from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { storeFile } from "@/lib/storage/store-file";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { deleteDraft } from "@/server/forms/delete-draft";
import { extendDraft } from "@/server/forms/extend-draft";
import { listDraftUploads } from "@/server/forms/list-draft-uploads";
import { readDraftUpload } from "@/server/forms/read-draft-upload";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Staff side of saved drafts: extend, delete (hard, with the reason in the audit), and the draft's files.
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let reader: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("forms-draft-staff", [["forms", "READ"], ["forms", "UPDATE"], ["forms", "DELETE"]]);
  reader = await makeVaultUser("forms-draft-reader", [["forms", "READ"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
});

async function makeForm(status: "PUBLISHED" | "ARCHIVED" = "PUBLISHED") {
  const suffix = randomBytes(4).toString("hex");
  return db.form.create({
    data: { workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "ds-" + suffix, publicId: "ds-" + suffix, status },
  });
}

async function makeDraft(formId: string, expiresAt = new Date(Date.now() + 10 * 86_400_000)) {
  return db.formDraft.create({
    data: {
      workspaceId: staff.workspaceId,
      formId,
      draftTokenHash: randomBytes(16).toString("hex"),
      draftTokenEncrypted: "not-used-here",
      answers: {},
      expiresAt,
    },
  });
}

// A real stored file attached to a draft, so deleting the draft has bytes to remove.
async function attachFile(formId: string, draftId: string, name = "statement.pdf") {
  const file = await storeFile(staff.ctx, { name, mimeType: "application/pdf", bytes: new TextEncoder().encode("%PDF-1.4 made up") });
  const upload = await db.formUpload.create({ data: { workspaceId: staff.workspaceId, formId, draftId, fileId: file.id, fieldKey: "statement" } });
  return { file, upload, provider: new LocalDiskProvider() };
}

function inDays(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

describe("extending a draft", () => {
  it("moves the last day, and the audit row keeps the reason", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await extendDraft(staff.ctx, { formId: form.id, draftId: draft.id, expiresOn: inDays(60), reason: "Client is travelling" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_EXTENDED", resourceId: form.id } });
    expect(JSON.stringify(audit)).toContain("Client is travelling");
  });

  it("refuses a day that is not after the current last day", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await expect(extendDraft(staff.ctx, { formId: form.id, draftId: draft.id, expiresOn: inDays(1), reason: "Too early" })).rejects.toThrow(ValidationError);
  });

  it("allows the 365th day from today (Singapore) and refuses the 366th", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const today = singaporeDayKey(new Date());
    await expect(extendDraft(staff.ctx, { formId: form.id, draftId: draft.id, expiresOn: shiftDayKey(today, 366), reason: "Too far" })).rejects.toThrow(ValidationError);
    await expect(extendDraft(staff.ctx, { formId: form.id, draftId: draft.id, expiresOn: shiftDayKey(today, 365), reason: "Last allowed day" })).resolves.toBeInstanceOf(Date);
  });

  it("refuses more than 365 days ahead", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await expect(extendDraft(staff.ctx, { formId: form.id, draftId: draft.id, expiresOn: inDays(400), reason: "Too far" })).rejects.toThrow(ValidationError);
  });

  it("refuses an expired draft and an archived form", async () => {
    const form = await makeForm();
    const expired = await makeDraft(form.id, new Date(Date.now() - 1000));
    await expect(extendDraft(staff.ctx, { formId: form.id, draftId: expired.id, expiresOn: inDays(30), reason: "Late" })).rejects.toThrow();
    const archived = await makeForm("ARCHIVED");
    const live = await makeDraft(archived.id);
    await expect(extendDraft(staff.ctx, { formId: archived.id, draftId: live.id, expiresOn: inDays(30), reason: "Archived" })).rejects.toThrow();
  });

  it("refuses a read-only person", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await expect(extendDraft(reader.ctx, { formId: form.id, draftId: draft.id, expiresOn: inDays(30), reason: "No rights" })).rejects.toThrow();
  });
});

describe("deleting a draft", () => {
  it("removes the draft and keeps the reason in the audit row", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await deleteDraft(staff.ctx, { formId: form.id, draftId: draft.id, reason: "Duplicate of another draft" });
    expect(await db.formDraft.count({ where: { id: draft.id } })).toBe(0);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_DELETED", resourceId: form.id } });
    expect(JSON.stringify(audit)).toContain("Duplicate of another draft");
  });

  it("needs a reason, and a person who may not delete is refused", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await expect(deleteDraft(staff.ctx, { formId: form.id, draftId: draft.id, reason: "   " })).rejects.toThrow(ValidationError);
    await expect(deleteDraft(reader.ctx, { formId: form.id, draftId: draft.id, reason: "Not mine" })).rejects.toThrow();
    expect(await db.formDraft.count({ where: { id: draft.id } })).toBe(1);
  });

  it("removes the draft first, then the stored bytes, the upload rows and the file row", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const { file, upload, provider } = await attachFile(form.id, draft.id);
    expect(await provider.exists(file.storageKey)).toBe(true);
    const result = await deleteDraft(staff.ctx, { formId: form.id, draftId: draft.id, reason: "Asked to remove it" });
    expect(result.filesLeft).toBe(0);
    expect(await provider.exists(file.storageKey)).toBe(false);
    expect(await db.formUpload.count({ where: { id: upload.id } })).toBe(0);
    expect(await db.storedFile.count({ where: { id: file.id } })).toBe(0);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_DELETED", resourceId: form.id } });
    expect(JSON.stringify(audit)).toContain("Asked to remove it");
  });

  it("keeps the file rows of a file whose bytes could not be removed, for the nightly cleanup, and still deletes the draft", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const { file, upload } = await attachFile(form.id, draft.id);
    const failing = vi.spyOn(LocalDiskProvider.prototype, "remove").mockRejectedValueOnce(new Error("disk busy"));
    try {
      const result = await deleteDraft(staff.ctx, { formId: form.id, draftId: draft.id, reason: "Duplicate" });
      expect(result.filesLeft).toBe(1);
    } finally {
      failing.mockRestore();
    }
    expect(await db.formDraft.count({ where: { id: draft.id } })).toBe(0);
    // Rows stay, now unattached, so the cleanup job finds the bytes again; nothing is orphaned silently.
    expect(await db.storedFile.count({ where: { id: file.id } })).toBe(1);
    expect(await db.formUpload.findUniqueOrThrow({ where: { id: upload.id } })).toMatchObject({ draftId: null, submissionId: null });
    await expect(readDraftUpload(staff.ctx, { formId: form.id, draftId: draft.id, uploadId: upload.id })).rejects.toThrow(NotFoundError);
  });

  it("keeps the draft, its upload and its bytes when the delete itself fails (bytes are removed only afterwards)", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const { file, upload, provider } = await attachFile(form.id, draft.id);
    const audit = vi.spyOn(auditModule, "writeAudit").mockRejectedValueOnce(new Error("audit store down"));
    try {
      await expect(deleteDraft(staff.ctx, { formId: form.id, draftId: draft.id, reason: "Duplicate" })).rejects.toThrow("audit store down");
    } finally {
      audit.mockRestore();
    }
    expect(await db.formDraft.count({ where: { id: draft.id } })).toBe(1);
    expect(await db.formUpload.findUniqueOrThrow({ where: { id: upload.id } })).toMatchObject({ draftId: draft.id });
    expect(await provider.exists(file.storageKey)).toBe(true);
  });

  it("refuses a draft of another form as not found", async () => {
    const formA = await makeForm();
    const formB = await makeForm();
    const draft = await makeDraft(formA.id);
    await expect(deleteDraft(staff.ctx, { formId: formB.id, draftId: draft.id, reason: "Wrong form" })).rejects.toThrow(NotFoundError);
  });
});

describe("a draft's files", () => {
  it("lists files of the draft only, oldest first, and masks an ID-shaped file name", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const other = await makeDraft(form.id);
    const { upload } = await attachFile(form.id, draft.id, "NRIC S1234567A.pdf");
    const rows = await listDraftUploads(staff.ctx, { formId: form.id, draftId: draft.id });
    expect(rows.map((row) => row.uploadId)).toEqual([upload.id]);
    expect(rows[0]!.fileName).not.toContain("S1234567A");
    // Regression: the download carried the full number the list had masked.
    expect((await readDraftUpload(staff.ctx, { formId: form.id, draftId: draft.id, uploadId: upload.id })).name).toBe(rows[0]!.fileName);
    expect(await listDraftUploads(staff.ctx, { formId: form.id, draftId: other.id })).toEqual([]);
  });

  it("returns a 404 for a file asked for through another draft", async () => {
    const form = await makeForm();
    const draftA = await makeDraft(form.id);
    const draftB = await makeDraft(form.id);
    const { upload } = await attachFile(form.id, draftA.id);
    await expect(readDraftUpload(staff.ctx, { formId: form.id, draftId: draftB.id, uploadId: upload.id })).rejects.toThrow(NotFoundError);
  });
});
