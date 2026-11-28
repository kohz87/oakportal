import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError } from "@/lib/errors";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";

// Renders the template with the sample company and returns the PDF for the browser to show.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const ctx = await requireCtx();
    const { bytes, fileName } = await renderTemplatePdf(ctx, id);
    const body = new Uint8Array(bytes).buffer as ArrayBuffer;
    return new Response(body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition("inline", fileName),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AppError) {
      return Response.json({ error: err.message }, { status: err.httpStatus });
    }
    console.error("Template preview failed", err instanceof Error ? err.name : "unknown error");
    return Response.json({ error: "The PDF could not be made. Check the template and try again." }, { status: 500 });
  }
}
