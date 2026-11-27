import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";
import { buildAuditCsv } from "@/server/audit-log/build-audit-csv";
import { exportAuditLog } from "@/server/audit-log/export-audit-log";
import { readAuditSearch } from "../_lib/read-audit-search";

// A byte-order mark, so spreadsheet programs read the file as UTF-8.
const BOM = String.fromCharCode(0xfeff);

// The filtered audit log as a CSV download. Errors come back as JSON with a message, never a stack.
export async function GET(request: Request) {
  try {
    const ctx = await requireCtx();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const result = await exportAuditLog(ctx, readAuditSearch(params));
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(BOM + buildAuditCsv(result.rows), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="audit-log-' + stamp + '.csv"',
        "Cache-Control": "no-store",
        "X-Export-Truncated": result.truncated ? "true" : "false",
      },
    });
  } catch (err) {
    const message = err instanceof AppError ? err.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: httpStatusOf(err) });
  }
}
