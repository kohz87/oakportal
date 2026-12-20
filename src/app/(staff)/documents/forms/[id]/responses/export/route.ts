import { requireCtx } from "@/lib/auth/require-ctx";
import { contentDisposition } from "@/lib/http/content-disposition";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { exportResponses } from "@/server/forms/export/export-responses";
import { parseResponseFilter } from "@/server/forms/responses/parse-response-filter";

export const runtime = "nodejs";

// The responses export: an .xlsx download of all responses, the current filters, or the ticked ones (ids, at most 200).
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireCtx();
    const { id } = await context.params;
    const url = new URL(request.url);
    const params: Record<string, string | string[]> = {};
    for (const key of new Set(url.searchParams.keys())) {
      const all = url.searchParams.getAll(key);
      params[key] = all.length > 1 ? all : (all[0] ?? "");
    }
    const { filter } = parseResponseFilter(params);
    const scopeWord = url.searchParams.get("scope");
    const scope = scopeWord === "all" || scopeWord === "selected" ? scopeWord : "filtered";
    const ids = (url.searchParams.get("ids") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value !== "")
      .slice(0, 200);
    const result = await exportResponses(ctx, { formId: id, scope, ...filter, ids, includeDrafts: url.searchParams.get("drafts") === "1" });
    return new Response(new Uint8Array(result.bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": contentDisposition("attachment", result.fileName),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Form responses export failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
