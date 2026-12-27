import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, ValidationError } from "@/lib/errors";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { renderWordSamplePdf } from "@/server/templates/convert-word/render-word-sample-pdf";
import { findPreview } from "@/server/templates/preview/find-preview";
import { keepPreview } from "@/server/templates/preview/keep-preview";

// The Word template filled with the sample company, as a PDF to look at beside its Oakportal version. GET: the PDF, or one just made (?made=…). POST: makes and keeps it, and answers where it is, as the preview of a template does.
const handle = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    const isPost = request.method === "POST";
    if (isPost && request.headers.get("sec-fetch-site") === "cross-site") throw new ValidationError("This request came from another site.");
    const ctx = await requireCtx();
    const { id } = await context.params;
    const { pathname, searchParams } = new URL(request.url);
    const made = isPost ? null : searchParams.get("made");
    const pdf = made ? await findPreview(ctx, id, made) : await renderWordSamplePdf(ctx, id);
    if (isPost) return new Response(null, { status: 201, headers: { Location: pathname + "?made=" + keepPreview(ctx, id, pdf), "Cache-Control": "no-store" } });
    return new Response(new Uint8Array(pdf.bytes), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": contentDisposition("inline", pdf.fileName), "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Word template sample failed", err);
    return new Response("The PDF could not be made. Try again.", { status: 500 });
  }
};

export { handle as GET, handle as POST };
