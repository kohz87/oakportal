import { contentDisposition } from "@/app/(staff)/documents/vault/[id]/file/_lib/content-disposition";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { readSubmissionUpload } from "@/server/forms/read-submission-upload";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export const runtime = "nodejs";

// A file a respondent sent. Always served as a download (never inline): it is untrusted client content.
export async function GET(_request: Request, context: { params: Promise<{ id: string; rid: string; uploadId: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id, rid, uploadId } = await context.params;
    const { name, mimeType, bytes } = await readSubmissionUpload(ctx, { formId: id, submissionId: rid, uploadId });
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
    logUnexpectedError("Form response file download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
