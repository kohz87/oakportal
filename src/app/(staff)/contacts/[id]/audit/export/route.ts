import { requireCtx } from "@/lib/auth/require-ctx";
import { buildAuditCsv } from "@/server/audit-log/build-audit-csv";
import { csvDownloadResponse } from "@/server/csv-export/csv-download-response";
import { csvErrorResponse } from "@/server/csv-export/csv-error-response";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { exportContactHistory } from "@/server/csv-export/export-contact-history";

// The contact's audit history as a CSV download.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const ctx = await requireCtx();
    const result = await exportContactHistory(ctx, { id });
    return csvDownloadResponse({ fileName: csvFileName("audit", result.name), csv: buildAuditCsv(result.rows), truncated: result.truncated });
  } catch (err) {
    return csvErrorResponse(err);
  }
}
