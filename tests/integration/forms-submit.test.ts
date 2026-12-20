import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { createContactFormLink } from "@/server/forms/create-contact-form-link";
import { getContactFormLinkUrl } from "@/server/forms/get-contact-form-link-url";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { setFieldMapping } from "@/server/forms/set-field-mapping";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { listSubmissions } from "@/server/forms/list-submissions";
import { getSubmission } from "@/server/forms/get-submission";
import { setResponseReviewStatus } from "@/server/forms/responses/set-response-review-status";
import { listDrafts } from "@/server/forms/list-drafts";
import { deleteDraft } from "@/server/forms/delete-draft";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { db as raw } from "@/lib/db/client";

const CLEAR_ID = "S1234567D";
let storageDir: string;
let workspaceId: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let formId: string;
let fields: { name: string; nric: string; upload: string };

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-"));
  process.env.STORAGE_PATH = storageDir;
  staff = await makeVaultUser("forms-submit", [
    ["forms", "READ"],
    ["forms", "CREATE"],
    ["forms", "UPDATE"],
    ["forms", "DELETE"],
  ]);
  workspaceId = staff.workspaceId;
  const form = await createForm(staff.ctx, { title: "Client onboarding" });
  formId = form.id;
  const nameField = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Company name", isRequired: true });
  const nricField = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "NRIC or passport number", isRequired: true });
  const uploadField = await addFormField(staff.ctx, { formId, type: "FILE_UPLOAD", label: "Proof of address" });
  await setFieldMapping(staff.ctx, { formId, fieldId: nameField.id, mapTo: "company.name" });
  fields = { name: nameField.key, nric: nricField.key, upload: uploadField.key };
  await publishForm(staff.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

function respondentCtx(linkId: string): Ctx {
  return { userId: null, workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "Kopi Lane respondent", linkId };
}

describe("form submissions", () => {
  it("refuses a link that is for another form", async () => {
    await expect(submitFormAnswers(respondentCtx("some-other-form"), { formId, answers: {} })).rejects.toThrow(PermissionError);
  });

  it("refuses a form that is not published", async () => {
    const draftForm = await createForm(staff.ctx, { title: "Not yet" });
    await addFormField(staff.ctx, { formId: draftForm.id, type: "SHORT_TEXT", label: "Anything" });
    await expect(submitFormAnswers(respondentCtx(draftForm.id), { formId: draftForm.id, answers: {} })).rejects.toThrow(NotFoundError);
  });

  it("stores the ID number encrypted and proposes the mapped answer for intake", async () => {
    const result = await submitFormAnswers(respondentCtx(formId), {
      formId,
      answers: { [fields.name]: "Kopi Lane Holdings Pte. Ltd.", [fields.nric]: " s 1234567-d " },
    });
    expect(result.proposalId).not.toBeNull();
    const submission = await db.formSubmission.findFirstOrThrow({ where: { id: result.submissionId } });
    expect(JSON.stringify(submission.answers)).not.toContain("1234567");
    const stored = (submission.answers as Record<string, { masked: string; encrypted: string }>)[fields.nric];
    expect(stored?.masked).toBe("S••••567D");
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: result.proposalId! }, include: { fields: true } });
    expect(proposal.sourceKind).toBe("FORM");
    expect(proposal.sourceRef).toBe(result.submissionId);
    expect(proposal.fields.map((row) => row.fieldKey)).toEqual(["company.name"]);
    expect(proposal.fields[0]?.currentValue).toBeNull();
    expect(JSON.stringify(proposal)).not.toContain("1234567");
  });

  it("moves draft uploads to the submission and removes the draft", async () => {
    const saved = await saveFormDraft(respondentCtx(formId), { formId, answers: { [fields.name]: "Harbourline Logistics Pte. Ltd." } });
    const upload = await storeFormUpload(respondentCtx(formId), {
      formId,
      fieldKey: fields.upload,
      draftId: saved.draftId,
      file: { name: "Address.png", type: "image/png", bytes: makePngBytes(40, 40) },
    });
    const result = await submitFormAnswers(respondentCtx(formId), {
      formId,
      draftId: saved.draftId,
      answers: { [fields.name]: "Harbourline Logistics Pte. Ltd.", [fields.nric]: CLEAR_ID, [fields.upload]: [upload.fileId] },
    });
    const moved = await db.formUpload.findFirstOrThrow({ where: { id: upload.uploadId } });
    expect(moved.submissionId).toBe(result.submissionId);
    expect(moved.draftId).toBeNull();
    expect(await db.formDraft.findFirst({ where: { id: saved.draftId } })).toBeNull();
  });

  it("flags a possible duplicate when another contact already holds the ID number", async () => {
    await raw.contact.create({
      data: {
        workspaceId,
        fullName: "Existing Contact",
        idNumberEncrypted: encryptIdNumber(CLEAR_ID),
        idNumberHash: hashIdNumber(CLEAR_ID),
      },
    });
    const result = await submitFormAnswers(respondentCtx(formId), {
      formId,
      answers: { [fields.name]: "Pasir Ridge Studio", [fields.nric]: CLEAR_ID },
    });
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: result.proposalId! } });
    expect(JSON.stringify(proposal.changes)).toContain("same ID number");
  });

  it("uses a personal link once and attaches the submission to its contact", async () => {
    const contact = await db.contact.create({ data: { workspaceId, fullName: "Mei Ling Tan" } });
    const link = await createContactFormLink(staff.ctx, { formId, contactId: contact.id });
    const copied = await getContactFormLinkUrl(staff.ctx, { formId, linkId: link.linkId });
    expect(copied).toContain("?link=");
    const first = await submitFormAnswers(respondentCtx(formId), {
      formId,
      contactLinkId: link.linkId,
      answers: { [fields.name]: "Kopi Lane Holdings Pte. Ltd.", [fields.nric]: "T1234567J" },
    });
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: first.proposalId! } });
    expect(proposal.contactId).toBe(contact.id);
    await expect(
      submitFormAnswers(respondentCtx(formId), { formId, contactLinkId: link.linkId, answers: { [fields.name]: "Again", [fields.nric]: "T1234567J" } }),
    ).rejects.toThrow();
  });

  it("attaches a file answered without a draft, and refuses the same file twice", async () => {
    const upload = await storeFormUpload(respondentCtx(formId), {
      formId,
      fieldKey: fields.upload,
      draftId: null,
      file: { name: "Passport.png", type: "image/png", bytes: makePngBytes(40, 40) },
    });
    const result = await submitFormAnswers(respondentCtx(formId), {
      formId,
      answers: { [fields.name]: "Mekong Lane Trading", [fields.nric]: CLEAR_ID, [fields.upload]: [upload.fileId] },
    });
    const attached = await db.formUpload.findFirstOrThrow({ where: { id: upload.uploadId } });
    expect(attached.submissionId).toBe(result.submissionId);
    await expect(
      submitFormAnswers(respondentCtx(formId), {
        formId,
        answers: { [fields.name]: "Mekong Lane Trading", [fields.nric]: CLEAR_ID, [fields.upload]: [upload.fileId] },
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("lists, reviews and reads responses, keeping the ID masked", async () => {
    const { rows } = await listSubmissions(staff.ctx, { formId });
    expect(rows.length).toBeGreaterThanOrEqual(3);
    const first = rows[0]!;
    const marked = await setResponseReviewStatus(staff.ctx, { formId, submissionId: first.id, status: "reviewed" });
    expect(marked.status).toBe("reviewed");
    const detail = await getSubmission(staff.ctx, { formId, submissionId: first.id });
    expect(detail.reviewState.byId).toBe(staff.userId);
    expect(JSON.stringify(detail.submission.answers)).not.toContain("1234567");
  });

  it("lists and deletes saved drafts", async () => {
    const saved = await saveFormDraft(respondentCtx(formId), { formId, answers: { [fields.name]: "Draft Only Pte. Ltd." } });
    const drafts = await listDrafts(staff.ctx, formId);
    expect(drafts.map((row) => row.id)).toContain(saved.draftId);
    await deleteDraft(staff.ctx, { formId, draftId: saved.draftId, reason: "Test clean-up" });
    expect((await listDrafts(staff.ctx, formId)).map((row) => row.id)).not.toContain(saved.draftId);
  });
});
