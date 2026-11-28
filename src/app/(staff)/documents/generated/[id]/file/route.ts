import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { AppError } from "@/lib/errors";
import { isMissingFileError } from "../../../_lib/is-missing-file-error";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";

// The PDF of a generated document, shown inline (the preview) or saved by the browser.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id } = await context.params;
    const { name, bytes } = await readGeneratedPdf(ctx, { documentId: id });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition("inline", name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    if (isMissingFileError(err)) return new Response("The stored file is missing.", { status: 404 });
    logUnexpectedError("Generated PDF download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}

