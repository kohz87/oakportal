import { uploadDownloadNames } from "@/server/forms/pdf/upload-download-names";
import type { AttachmentRow } from "@/server/forms/responses/load-attachment-rows";

// The download names of one owner's files (a response or a saved draft), by upload id, from the form's file-name templates.
export function nameOwnerFiles(
  files: readonly AttachmentRow[],
  context: {
    fieldTemplates: ReadonlyMap<string, string>;
    form: { title: string; slug: string };
    submissionId: string;
    submittedAt: Date;
    answers: Record<string, unknown>;
  },
): Map<string, string> {
  return uploadDownloadNames({
    uploads: files.map((file) => ({ uploadId: file.uploadId, fieldKey: file.fieldKey, fileName: file.name, mimeType: file.mimeType })),
    fieldTemplates: context.fieldTemplates,
    formTitle: context.form.title,
    formSlug: context.form.slug,
    submissionId: context.submissionId,
    submittedAt: context.submittedAt,
    answers: context.answers,
  });
}
