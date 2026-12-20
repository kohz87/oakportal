import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { toInputJson } from "@/lib/db/to-input-json";
import { deleteAttachmentSchema } from "./response-schemas";
import { removeFileBytes } from "./remove-file-bytes";
import { removeUploadFromAnswers } from "./remove-upload-from-answers";

// Deletes one file from a live response: its bytes first, then, in one transaction, the answer that named it, the upload and the stored file,
// and an audit entry. If the bytes cannot be removed nothing else changes.
export async function deleteResponseAttachment(ctx: Ctx, input: unknown): Promise<{ uploadId: string }> {
  await requirePermission(ctx, "forms", "delete");
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can delete a file.");
  const data = parseOrThrow(deleteAttachmentSchema, input);
  const db = getScopedDb(ctx);
  const submission = await db.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
    select: { id: true },
  });
  if (!submission) throw new NotFoundError("Response not found");
  const upload = await db.formUpload.findFirst({
    where: { id: data.uploadId, submissionId: submission.id, formId: data.formId },
    select: { id: true, fileId: true },
  });
  if (!upload) throw new NotFoundError("File not found");
  const file = await db.storedFile.findFirst({ where: { id: upload.fileId }, select: { name: true, storageKey: true, provider: true } });
  if (!file) throw new NotFoundError("File not found");
  if (!(await removeFileBytes({ provider: file.provider, storageKey: file.storageKey }))) {
    throw new ConflictError("The file could not be removed, so nothing was deleted. Try again.");
  }
  await db.$transaction(async (tx) => {
    const current = await tx.formSubmission.findFirst({ where: { id: submission.id }, select: { answers: true } });
    const answers = current && current.answers !== null && typeof current.answers === "object" && !Array.isArray(current.answers) ? (current.answers as Record<string, unknown>) : {};
    await tx.formSubmission.updateMany({
      where: { id: submission.id, formId: data.formId },
      data: { answers: toInputJson(removeUploadFromAnswers(answers, [upload.id, upload.fileId])) },
    });
    await tx.formUpload.delete({ where: { id: upload.id } });
    await tx.storedFile.delete({ where: { id: upload.fileId } });
    await writeAudit(tx, ctx, {
      action: "FORM_RESPONSE_ATTACHMENT_DELETED",
      resource: "forms",
      resourceId: submission.id,
      summary: "Deleted a file from a form response",
      after: { uploadId: upload.id, reason: data.reason, name: maskIdText(file.name) },
    });
  });
  return { uploadId: upload.id };
}
