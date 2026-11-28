import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError } from "@/lib/errors";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export const runtime = "nodejs";

// A PDF of one response. requireCtx needs a signed-in person and renderResponsePdf checks forms read in the workspace.
export async function GET(_request: Request, context: { params: Promise<{ id: string; rid: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id, rid } = await context.params;
    const { name, bytes } = await renderResponsePdf(ctx, { formId: id, submissionId: rid });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition("attachment", name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Form response PDF failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
