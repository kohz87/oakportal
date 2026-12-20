import { db } from "@/lib/db/client";
import { isAdvisoryLockHeld } from "./is-advisory-lock-held";

const DEFAULT_OLDER_THAN_MS = 2 * 60 * 60 * 1000;

export const STALE_RUN_DETAIL = "Marked failed after restart";

// Marks RUNNING job rows that started before the cutoff as FAILED. Returns how many were marked.
// A job whose advisory lock is still held is alive (a long run, or a run in another process), so its rows are left alone.
// runJob takes that lock for the whole run, and Postgres drops it when the process dies.
export async function sweepStaleRuns(olderThanMs: number = DEFAULT_OLDER_THAN_MS): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanMs);
  const stale = await db.jobRun.findMany({ where: { status: "RUNNING", startedAt: { lt: cutoff } }, select: { id: true, name: true } });
  const dead: string[] = [];
  const alive = new Map<string, boolean>();
  for (const run of stale) {
    if (!alive.has(run.name)) alive.set(run.name, await isAdvisoryLockHeld("job:" + run.name));
    if (!alive.get(run.name)) dead.push(run.id);
  }
  if (dead.length === 0) return 0;
  const result = await db.jobRun.updateMany({
    where: { id: { in: dead }, status: "RUNNING" },
    data: { status: "FAILED", finishedAt: new Date(), detail: STALE_RUN_DETAIL },
  });
  return result.count;
}
