import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";
import { exportAskScoreHistory } from "@/server/score/export-ask-score-history";
import { readQuestionSearch } from "./read-question-search";

// The person's own questions (all, or the ?q= search; `filtered` says which) as a download. Shared by the Markdown and CSV routes so both check the
// session the same way; each route turns the rows into its own file. Errors come back as JSON with a message, never a
// stack, and never a file.
export async function askScoreExportResponse(
  request: Request,
  respond: (result: Awaited<ReturnType<typeof exportAskScoreHistory>> & { filtered: boolean }) => Response,
): Promise<Response> {
  try {
    const ctx = await requireCtx();
    const { q } = readQuestionSearch(Object.fromEntries(new URL(request.url).searchParams));
    return respond({ ...(await exportAskScoreHistory(ctx, q)), filtered: q !== "" });
  } catch (err) {
    const message = err instanceof AppError ? err.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: httpStatusOf(err) });
  }
}
