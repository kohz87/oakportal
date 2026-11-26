import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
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
        "Content-Disposition": 'inline; filename="' + name.replace(/"/g, "") + '"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    console.error("Generated PDF download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}

