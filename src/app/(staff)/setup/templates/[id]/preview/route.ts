import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError, ValidationError } from "@/lib/errors";
import { readSectionTicks } from "@/lib/templates/sections/read-section-ticks";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { parseJsonField } from "../../../_lib/parse-json-field";

// Renders the template with the sample company and returns the PDF for the browser to show. GET: as it was last published, with the sections ticked in the link (?on=…&off=…). POST: the text on the screen of its page, with
// its page size and the same ticks, all in the form. Nothing is stored.
const handle = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  try {
    // A form post from another site is refused (defence in depth; the session cookie is SameSite=Lax as well).
    if (request.method === "POST" && request.headers.get("sec-fetch-site") === "cross-site") throw new ValidationError("This request came from another site.");
    const ctx = await requireCtx();
    const form = request.method === "POST" ? await request.formData() : null;
    const ticks = readSectionTicks(form ? new URLSearchParams(String(form.get("ticks") ?? "")) : new URL(request.url).searchParams);
    const { bytes, fileName } = await renderTemplatePdf(ctx, id, ticks, form ? { contentJson: parseJsonField(form.get("contentJson")), pageSize: form.get("pageSize") } : undefined);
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
};

export { handle as GET, handle as POST };
