import { db } from "@/lib/db/client";
import type { JobContext } from "../types";
import { DAY_MS } from "@/lib/time/ms-constants";

// Job history is kept this long (DECISIONS 20): automations-run alone writes 1,440 rows a day.
export const JOB_RUN_RETENTION_DAYS = 30;

// The daily clean-up of platform rows: old sessions, reset tokens, sign-in attempts and job history.
// Idempotent: deleting rows that are already gone changes nothing.
export async function cleanupAuthJob(ctx?: JobContext): Promise<string> {
  const now = Date.now();
  const sessionCutoff = new Date(now - 30 * DAY_MS);
  const resetCutoff = new Date(now - DAY_MS);
  const attemptCutoff = new Date(now - 7 * DAY_MS);

  const sessions = await db.session.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: sessionCutoff } }, { revokedAt: { lt: sessionCutoff } }],
    },
  });
  const resets = await db.passwordResetToken.deleteMany({
    where: { expiresAt: { lt: resetCutoff } },
  });
  const attempts = await db.authAttempt.deleteMany({
    where: { at: { lt: attemptCutoff } },
  });

  // JobRun is a platform table; rows with and without a workspace go.
  const jobRuns = await db.jobRun.deleteMany({
    where: { startedAt: { lt: new Date(now - JOB_RUN_RETENTION_DAYS * DAY_MS) } },
  });

  ctx?.log.info("auth cleanup done", { sessions: sessions.count, resets: resets.count, attempts: attempts.count, jobRuns: jobRuns.count });
  return `Deleted ${sessions.count} sessions, ${resets.count} reset tokens, ${attempts.count} auth attempts, ${jobRuns.count} job runs`;
}
