import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { contentDisposition } from "@/lib/http/content-disposition";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { DOCX_MIME_TYPE } from "@/server/generation/read-generated-docx";
import { readWordTemplateDownload } from "@/server/templates/read-word-template-download";

// The Word file an older version of a Word template had (?version=2), saved by the browser.
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id } = await context.params;
    const { name, bytes } = await readWordTemplateDownload(ctx, id, Number(new URL(request.url).searchParams.get("version")) || 0);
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
    logUnexpectedError("Word template version download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
