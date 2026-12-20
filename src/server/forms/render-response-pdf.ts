import type { Ctx } from "@/lib/ctx/types";
import { escapeHtml } from "@/lib/templates/escape-html";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { formatDateTime } from "@/lib/time/format-date-time";
import { buildResponsePdfHtml } from "./build-response-pdf-html";
import { loadResponsePdfData } from "./pdf/load-response-pdf-data";

// A PDF of one response, laid out like the form: the workspace logo and footer (unless the form hides them), the description, the answers by
// their widths, drawn signatures, info blocks marked for the PDF and repeating entries as cards. ID numbers are masked. The file name follows
// the form's naming setting. Reading goes through getSubmission, so the forms read permission and the workspace scope apply.
export async function renderResponsePdf(ctx: Ctx, input: { formId: string; submissionId: string; audience?: "staff" | "respondent" }) {
  const data = await loadResponsePdfData(ctx, input);
  const html = buildResponsePdfHtml({
    title: data.title,
    description: data.description,
    reference: data.reference,
    submittedText: formatDateTime(data.submittedAt),
    respondent: data.respondent,
    company: data.company,
    logoDataUri: data.hideLogo ? null : data.logoDataUri,
    items: data.items,
  });
  const footer = data.hideFooter || data.firmName === "" ? undefined : `<div class="footer-band" style="font-size:8pt;width:100%;text-align:center">© ${escapeHtml(data.firmName)}</div>`;
  const bytes = await htmlToPdf({ html, pageSize: "A4", margins: { top: 16, right: 14, bottom: 18, left: 14 }, ...(footer ? { footer } : {}) });
  return { name: data.fileName, bytes };
}
