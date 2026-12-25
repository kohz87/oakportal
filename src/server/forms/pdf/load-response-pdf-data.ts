import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { exportFieldTemplates } from "@/server/forms/export/export-field-templates";
import { uploadNameMap } from "@/server/forms/export/upload-name-map";
import { givenCompanyName } from "@/server/forms/given-company-name";
import { getSubmission } from "@/server/forms/get-submission";
import { loadFormOrThrow } from "@/server/forms/load-form-or-throw";
import { loadAttachmentRows } from "@/server/forms/responses/load-attachment-rows";
import { responseReference } from "@/server/forms/responses/response-reference";
import { uploadDownloadNames } from "./upload-download-names";
import { buildPdfItems } from "./build-pdf-items";
import { loadPdfLogo } from "./pdf-logo-data-uri";
import { responsePdfFileName } from "./response-pdf-file-name";
import type { ResponsePdfItem } from "./pdf-types";

export interface ResponsePdfData {
  title: string;
  description: string | null;
  reference: string;
  submittedAt: Date;
  respondent: string;
  company: string | null;
  firmName: string;
  logoDataUri: string | null;
  hideLogo: boolean;
  hideFooter: boolean;
  items: ResponsePdfItem[];
  attachments: string[];
  fileName: string;
}

// Everything the response PDF needs, from one response: masked answers, the questions as they were asked, the form's settings, the workspace name and logo, and
// the download names of the files. Forms read is enough; the logo is read without workspace permission.
export async function loadResponsePdfData(
  ctx: Ctx,
  input: { formId: string; submissionId: string; /** The respondent's own copy: the company is the one they typed, never the firm's record of it. */ audience?: "staff" | "respondent" },
): Promise<ResponsePdfData> {
  const detail = await getSubmission(ctx, input);
  const { submission, fields, leftovers } = detail;
  // The notes about edited questions, and answers known only by their key, are for staff.
  const forStaff = input.audience !== "respondent";
  const removed = forStaff ? detail.removedFields : detail.removedFields.filter((field) => !leftovers.has(field.key));
  const form = await loadFormOrThrow(ctx, input.formId);
  const settings = readFormSettings(form.settings);
  const firm = await getWorkspaceFirm(ctx.workspaceId);
  const logoDataUri = settings.hideLogo ? null : await loadPdfLogo(ctx);
  const answers = submission.answers as Record<string, unknown>;
  const uploads = (await loadAttachmentRows(ctx, [submission.id])).get(submission.id) ?? [];
  const names = uploadDownloadNames({
    uploads: uploads.map((file) => ({ uploadId: file.uploadId, fieldKey: file.fieldKey, fileName: file.name, mimeType: file.mimeType })),
    fieldTemplates: exportFieldTemplates([...fields, ...removed]),
    formTitle: form.title,
    formSlug: form.slug,
    submissionId: submission.id,
    submittedAt: submission.submittedAt,
    answers,
  });
  const items = buildPdfItems({ fields, removed, ...(forStaff ? { edited: detail.edited } : {}), answers, uploadNames: uploadNameMap(uploads, names), files: uploads.map((file) => ({ fieldKey: file.fieldKey, name: names.get(file.uploadId) ?? maskIdText(file.name) })) });
  return {
    title: form.title,
    description: form.description,
    reference: responseReference(submission.id),
    submittedAt: submission.submittedAt,
    respondent: maskIdText(submission.respondentName ?? submission.respondentEmail ?? ""),
    company: input.audience === "respondent" ? givenCompanyName(fields, answers) : (detail.companyName ?? givenCompanyName(fields, answers)),
    firmName: firm.name,
    logoDataUri,
    hideLogo: settings.hideLogo,
    hideFooter: settings.hideFooter,
    items,
    attachments: uploads.map((file) => names.get(file.uploadId) ?? maskIdText(file.name)),
    fileName: responsePdfFileName({
      template: settings.fileNaming.pdfTemplate,
      formTitle: form.title,
      formSlug: form.slug,
      submissionId: submission.id,
      submittedAt: submission.submittedAt,
      answers,
    }),
  };
}
