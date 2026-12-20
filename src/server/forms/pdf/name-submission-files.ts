import type { FormField } from "@/generated/prisma/client";
import { exportFieldTemplates } from "@/server/forms/export/export-field-templates";
import type { SubmissionUploadRow } from "@/server/forms/list-submission-uploads";
import { uploadDownloadNames } from "./upload-download-names";

// The download name of each file of one response, by upload id: the question's file-name template filled in, or the stored name. The
// answers passed in must already be masked, since template placeholders can pull answer text into a file name.
export function nameSubmissionFiles(input: {
  form: { title: string; slug: string };
  fields: readonly Pick<FormField, "key" | "validation">[];
  submission: { id: string; submittedAt: Date; answers: Record<string, unknown> };
  files: readonly SubmissionUploadRow[];
}): Map<string, string> {
  return uploadDownloadNames({
    uploads: input.files.map((file) => ({ uploadId: file.uploadId, fieldKey: file.fieldKey, fileName: file.fileName, mimeType: file.mimeType })),
    fieldTemplates: exportFieldTemplates(input.fields),
    formTitle: input.form.title,
    formSlug: input.form.slug,
    submissionId: input.submission.id,
    submittedAt: input.submission.submittedAt,
    answers: input.submission.answers,
  });
}
