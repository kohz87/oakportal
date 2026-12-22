import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { renderWordSamplePdf } from "@/server/templates/convert-word/render-word-sample-pdf";

// The Word template filled with the sample company, as a PDF to look at beside its Oakportal version.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { bytes, fileName } = await renderWordSamplePdf(ctx, (await context.params).id);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": contentDisposition("inline", fileName), "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof AppError) return Response.json({ error: err.message }, { status: err.httpStatus });
    logUnexpectedError("Word template sample failed", err);
    return Response.json({ error: "The PDF could not be made. Try again." }, { status: 500 });
  }
}
