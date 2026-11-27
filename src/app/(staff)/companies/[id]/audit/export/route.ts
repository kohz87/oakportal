import { requireCtx } from "@/lib/auth/require-ctx";
import { buildAuditCsv } from "@/server/audit-log/build-audit-csv";
import { csvDownloadResponse } from "@/server/csv-export/csv-download-response";
import { csvErrorResponse } from "@/server/csv-export/csv-error-response";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { exportCompanyHistory } from "@/server/csv-export/export-company-history";
import { parseAuditKindFilter } from "../../_components/audit-kind-filter";

// The company's audit history as a CSV download, with the tab's ?kind= filter applied.
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const ctx = await requireCtx();
    const kind = parseAuditKindFilter(new URL(request.url).searchParams.get("kind") ?? undefined);
    const result = await exportCompanyHistory(ctx, { id, kind: kind === "all" ? undefined : kind });
    return csvDownloadResponse({ fileName: csvFileName("audit", result.name), csv: buildAuditCsv(result.rows), truncated: result.truncated });
  } catch (err) {
    return csvErrorResponse(err);
  }
}
