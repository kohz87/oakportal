import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { NotFoundError } from "@/lib/errors";
import { clientIp } from "@/lib/http/client-ip";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { checkReceiptRate } from "@/server/forms/public/receipt/check-receipt-rate";
import { checkReceiptToken } from "@/server/forms/public/receipt/check-receipt-token";
import { loadFormRow } from "@/server/forms/public/load-form-row";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ publicId: string }> };

// The respondent's copy of their answers, as a PDF download. The token in the address must be a live receipt token for this form and this
// response (page or mail scope). Limits apply before anything is built. Chrome must be available on the process that serves this route.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  const form = await resolveFormByPublicId(publicId);
  if (!form) return plain(404, "Not found");
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const checked = checkReceiptToken(token, form.formId, ["page", "mail"], Date.now());
  if (!checked) {
    // A link that was made by us but has run out says so; anything else (a changed or foreign token) is a plain 404.
    return checkReceiptToken(token, form.formId, ["page", "mail"], 0) ? plain(410, "This link has expired.") : plain(404, "Not found");
  }
  // The form turned the download and copy actions off: the token in an old address no longer gives the PDF.
  const row = await loadFormRow(makeFormPublicCtx(form.workspaceId, form.formId), form.formId);
  if (!row || !readFormSettings(row.settings).completion.showPdfActions) return plain(404, "Not found");
  if (!(await checkReceiptRate({ kind: "pdf", ip: clientIp(request.headers), submissionId: checked.submissionId }))) {
    return plain(429, "Too many downloads. Try again later.");
  }
  try {
    const ctx = makeSystemCtx(form.workspaceId, "Form respondent copy", ["forms:read"]);
    const pdf = await renderResponsePdf(ctx, { formId: form.formId, submissionId: checked.submissionId, audience: "respondent" });
    return new Response(new Uint8Array(pdf.bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition("attachment", pdf.name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (err) {
    if (err instanceof NotFoundError) return plain(404, "Not found");
    logUnexpectedError("Respondent PDF could not be made", err);
    return plain(503, "The PDF could not be made. Please try again later.");
  }
}

// A short plain-text answer with no-store and nosniff.
function plain(status: number, text: string): Response {
  return new Response(text, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" },
  });
}
