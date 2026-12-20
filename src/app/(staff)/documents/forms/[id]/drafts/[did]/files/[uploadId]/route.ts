import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { readDraftUpload } from "@/server/forms/read-draft-upload";

export const runtime = "nodejs";

// A file a saved draft holds. Always a download (never inline): it is untrusted client content, and nosniff stops a browser
// from guessing another type. Needs forms read; the file must belong to that draft of that form.
export async function GET(_request: Request, context: { params: Promise<{ id: string; did: string; uploadId: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id, did, uploadId } = await context.params;
    const { name, mimeType, bytes } = await readDraftUpload(ctx, { formId: id, draftId: did, uploadId });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": mimeType || "application/octet-stream",
        "Content-Disposition": contentDisposition("attachment", name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Form draft file download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
