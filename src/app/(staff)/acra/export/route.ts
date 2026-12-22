import { requireCtx } from "@/lib/auth/require-ctx";
import { csvDownloadResponse } from "@/server/csv-export/csv-download-response";
import { csvErrorResponse } from "@/server/csv-export/csv-error-response";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { exportAcraEntities } from "@/server/csv-export/export-acra-entities";
import { ACRA_SORT_KEYS } from "@/server/acra/acra-sort-keys";
import { readSort } from "@/lib/sort/read-sort";
import { buildAcraCsv } from "../_lib/build-acra-csv";
import { buildAcraRow } from "../_lib/build-acra-row";

// The ACRA register as a CSV download, with the page's ?q= search and ?sort= order.
export async function GET(request: Request) {
  try {
    const ctx = await requireCtx();
    const params = new URL(request.url).searchParams;
    const sort = readSort(Object.fromEntries(params), ACRA_SORT_KEYS);
    const result = await exportAcraEntities(ctx, { query: params.get("q") ?? "", sort });
    return csvDownloadResponse({ fileName: csvFileName("acra-records"), csv: buildAcraCsv(result.rows.map((row) => buildAcraRow(row, ""))), truncated: result.truncated });
  } catch (err) {
    return csvErrorResponse(err);
  }
}
