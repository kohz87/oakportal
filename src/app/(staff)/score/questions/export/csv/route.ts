import { buildAskScoreCsv } from "@/server/score/build-ask-score-csv";
import { csvDownloadResponse } from "@/server/csv-export/csv-download-response";
import { csvFileName } from "@/server/csv-export/csv-file-name";
import { askScoreExportResponse } from "../../_lib/ask-score-export-response";

// The person's own Ask Score questions and answers as a CSV download. A search export is named "ask-score-filtered-<day>.csv", so it is not mistaken for everything.
export async function GET(request: Request) {
  return askScoreExportResponse(request, ({ rows, truncated, filtered }) =>
    csvDownloadResponse({ fileName: csvFileName("ask-score", filtered ? "filtered" : ""), csv: buildAskScoreCsv(rows), truncated }),
  );
}
