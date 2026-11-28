import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { AppError } from "@/lib/errors";
import { isMissingFileError } from "../../../_lib/is-missing-file-error";
import { DOCX_MIME_TYPE, readGeneratedDocx } from "@/server/generation/read-generated-docx";

// The Word file of a generated document, saved by the browser.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id } = await context.params;
    const { name, bytes } = await readGeneratedDocx(ctx, { documentId: id });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": DOCX_MIME_TYPE,
        "Content-Disposition": contentDisposition("attachment", name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    if (isMissingFileError(err)) return new Response("The stored file is missing.", { status: 404 });
    logUnexpectedError("Generated Word download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
