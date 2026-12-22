import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError } from "@/lib/errors";
import { readSectionTicks } from "@/lib/templates/sections/read-section-ticks";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Renders the template with the sample company, and the sections ticked in the link (?on=…&off=…), and returns the PDF for the browser to show.
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const ctx = await requireCtx();
    const { bytes, fileName } = await renderTemplatePdf(ctx, id, readSectionTicks(new URL(request.url).searchParams));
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
    logUnexpectedError("Template preview failed", err);
    return Response.json({ error: "The PDF could not be made. Check the template and try again." }, { status: 500 });
  }
}
