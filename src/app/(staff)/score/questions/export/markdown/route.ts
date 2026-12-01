import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { buildAskScoreMarkdown } from "@/server/score/build-ask-score-markdown";
import { askScoreExportResponse } from "../../_lib/ask-score-export-response";

// The person's own Ask Score questions and answers as a Markdown download. The file date is the Singapore day; a search export says "filtered" in its name and first line.
export async function GET(request: Request) {
  return askScoreExportResponse(
    request,
    ({ rows, truncated, filtered }) =>
      new Response(buildAskScoreMarkdown(rows, truncated, filtered), {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": 'attachment; filename="ask-score-' + (filtered ? "filtered-" : "") + singaporeDayKey(new Date()) + '.md"',
          "Cache-Control": "no-store",
          "X-Export-Truncated": truncated ? "true" : "false",
        },
      }),
  );
}
