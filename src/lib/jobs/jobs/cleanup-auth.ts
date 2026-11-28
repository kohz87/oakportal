import { db } from "@/lib/db/client";
import type { JobContext } from "../types";
import { DAY_MS } from "@/lib/time/ms-constants";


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

  ctx?.log.info("auth cleanup done", { sessions: sessions.count, resets: resets.count, attempts: attempts.count });
  return `Deleted ${sessions.count} sessions, ${resets.count} reset tokens, ${attempts.count} auth attempts`;
}
