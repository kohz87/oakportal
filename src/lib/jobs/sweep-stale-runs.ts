import { db } from "@/lib/db/client";

const DEFAULT_OLDER_THAN_MS = 2 * 60 * 60 * 1000;

export const STALE_RUN_DETAIL = "Marked failed after restart";

// Marks RUNNING job rows that started before the cutoff as FAILED. Returns how many were marked.
export async function sweepStaleRuns(olderThanMs: number = DEFAULT_OLDER_THAN_MS): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanMs);
  const result = await db.jobRun.updateMany({
    where: { status: "RUNNING", startedAt: { lt: cutoff } },
    data: { status: "FAILED", finishedAt: new Date(), detail: STALE_RUN_DETAIL },
  });
  return result.count;
}
