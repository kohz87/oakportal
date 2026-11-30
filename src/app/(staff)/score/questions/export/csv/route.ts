import { buildAskScoreCsv } from "@/server/score/build-ask-score-csv";
import { csvDownloadResponse } from "@/server/csv-export/csv-download-response";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { askScoreExportResponse } from "../../_lib/ask-score-export-response";

// The person's own Ask Score questions and answers as a CSV download.
export async function GET(request: Request) {
  return askScoreExportResponse(request, ({ rows, truncated }) =>
    csvDownloadResponse({ fileName: csvFileName("ask-score"), csv: buildAskScoreCsv(rows), truncated }),
  );
}
