import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { isMissingFileError } from "@/lib/storage/is-missing-file-error";
import { readEditorDocx } from "@/server/generation/read-editor-docx";

const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// The Word file of a Word document, read by the in-app editor. Not a download: nothing is audited and the file is never kept by the browser.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id } = await context.params;
    const bytes = await readEditorDocx(ctx, { documentId: id });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": DOCX_MIME_TYPE,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    if (isMissingFileError(err)) return new Response("The stored file is missing.", { status: 404 });
    logUnexpectedError("Word document for the editor failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
