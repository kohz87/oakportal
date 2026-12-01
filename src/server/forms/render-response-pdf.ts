import type { Ctx } from "@/lib/ctx/types";
import { formatDateTime } from "@/lib/time/format";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { attachmentNames } from "./attachment-names";
import { buildResponsePdfHtml } from "./build-response-pdf-html";
import { getSubmission } from "./get-submission";
import { answerChoicesFor } from "./answer-choices-for";
import { responseAnswerText } from "./response-answer-text";

// A PDF of one response: the answers in question order (ID numbers masked) and the names of the files sent.
// Reading goes through getSubmission, so the forms read permission and the workspace scope apply.
export async function renderResponsePdf(ctx: Ctx, input: { formId: string; submissionId: string }) {
  const { submission, form, fields, companyName, files } = await getSubmission(ctx, input);
  const answers = (submission.answers && typeof submission.answers === "object" ? submission.answers : {}) as Record<string, unknown>;
  const rows = fields.flatMap((field) => {
    const value = responseAnswerText(answers[field.key], field.type, answerChoicesFor(field, fields));
    return value ? [{ label: field.label ?? field.key, value }] : [];
  });
  const html = buildResponsePdfHtml({
    formTitle: form?.title ?? "Form",
    respondentName: submission.respondentName ?? "Unnamed respondent",
    submittedAt: formatDateTime(submission.submittedAt),
    companyName,
    answers: rows,
    attachments: [...attachmentNames(files, (key) => fields.find((field) => field.key === key)?.label ?? null).values()],
  });
  const bytes = await htmlToPdf({ html, pageSize: "A4", margins: { top: 18, right: 16, bottom: 18, left: 16 } });
  const safe = (submission.respondentName ?? "response").replace(/[^A-Za-z0-9 _-]/g, "").trim() || "response";
  return { name: "Response - " + safe + ".pdf", bytes };
}
