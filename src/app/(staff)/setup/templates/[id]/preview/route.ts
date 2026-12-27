import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError, ValidationError } from "@/lib/errors";
import { readSectionTicks } from "@/lib/templates/sections/read-section-ticks";
import { findPreview } from "@/server/templates/preview/find-preview";
import { keepPreview } from "@/server/templates/preview/keep-preview";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { parseJsonField } from "../../../_lib/parse-json-field";

// Renders the template with the sample company. GET: the PDF for the browser to show, as it was last published, with the sections ticked in the link (?on=…&off=…). POST: the text on the screen of its page, with
// its page size and the same ticks, all in the form; without a text it is the published one. It is kept in memory for two hours and the answer is where (?made=…), so the tab that opens it has its file name and nothing is made twice.
const handle = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  try {
    // A form post from another site is refused (defence in depth; the session cookie is SameSite=Lax as well).
    if (request.method === "POST" && request.headers.get("sec-fetch-site") === "cross-site") throw new ValidationError("This request came from another site.");
    const ctx = await requireCtx();
    const made = request.method === "GET" ? new URL(request.url).searchParams.get("made") : null;
    const form = request.method === "POST" ? await request.formData() : null;
    const ticks = readSectionTicks(form ? new URLSearchParams(String(form.get("ticks") ?? "")) : new URL(request.url).searchParams);
    const pdf = made ? await findPreview(ctx, id, made) : await renderTemplatePdf(ctx, id, ticks, form?.has("contentJson") ? { contentJson: parseJsonField(form.get("contentJson")), pageSize: form.get("pageSize") } : undefined);
    if (form) return new Response(null, { status: 201, headers: { Location: new URL(request.url).pathname + "?made=" + keepPreview(ctx, id, pdf), "Cache-Control": "no-store" } });
    const { bytes, fileName } = pdf;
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
      return new Response(err.message, { status: err.httpStatus });
    }
    logUnexpectedError("Template preview failed", err);
    return new Response("The PDF could not be made. Check the template and try again.", { status: 500 });
  }
};

export { handle as GET, handle as POST };
