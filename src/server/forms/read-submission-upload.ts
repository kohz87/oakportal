import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskedAnswerRecord } from "./export/masked-answer-record";
import { listSubmissionUploads } from "./list-submission-uploads";
import { nameSubmissionFiles } from "./pdf/name-submission-files";
import { submissionUploadRefSchema } from "./schemas";

// The bytes of one file sent with a response. Needs forms read; the file must belong to that response of that form.
export async function readSubmissionUpload(ctx: Ctx, input: unknown) {
  const { formId, submissionId, uploadId } = parseOrThrow(submissionUploadRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({ where: { id: submissionId, formId, deletedAt: null }, select: { id: true, submittedAt: true, answers: true } });
  if (!submission) throw new NotFoundError("Response not found");
  const upload = await scoped.formUpload.findFirst({ where: { id: uploadId, submissionId }, select: { fileId: true } });
  if (!upload) throw new NotFoundError("File not found");
  const { file, bytes } = await readStoredFile(ctx, upload.fileId);
  // A question's file-name template names the download; without one the stored name stays.
  const [form, fields, files] = await Promise.all([
    scoped.form.findFirst({ where: { id: formId }, select: { title: true, slug: true } }),
    scoped.formField.findMany({ where: { formId }, select: { key: true, validation: true } }),
    listSubmissionUploads(ctx, submissionId),
  ]);
  const names = nameSubmissionFiles({
    form: { title: form?.title ?? "", slug: form?.slug ?? "" },
    fields,
    submission: { id: submission.id, submittedAt: submission.submittedAt, answers: maskedAnswerRecord(submission.answers) },
    files,
  });
  return { name: names.get(uploadId) ?? file.name, mimeType: file.mimeType, bytes };
}
