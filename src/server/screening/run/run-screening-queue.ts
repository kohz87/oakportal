import { randomUUID } from "node:crypto";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { endLostRuns } from "./end-lost-runs";
import { workOnRun } from "./work-on-run";

export interface QueueOutcome {
  done: number;
  /** Ended without a result for every name; the Screening card says why. */
  stopped: number;
  /** Workspaces where the work itself broke. */
  broken: number;
}

// Works through every waiting check, one after another, because one sign-in serves them all. Only one process does so at a time; for another it returns at once, and the job of the next minute takes what is left.
export async function runScreeningQueue(): Promise<QueueOutcome> {
  const outcome: QueueOutcome = { done: 0, stopped: 0, broken: 0 };
  await withAdvisoryLock("screening-queue", async () => {
    for (const workspaceId of await listActiveWorkspaceIds()) {
      const ctx = makeSystemCtx(workspaceId, "Sentroweb check");
      const db = getScopedDb(ctx);
      try {
        outcome.stopped += await endLostRuns(ctx);
        for (;;) {
          const next = await db.screeningRun.findFirst({ where: { status: "QUEUED" }, orderBy: { createdAt: "asc" }, select: { id: true } });
          if (!next) break;
          const claimToken = randomUUID();
          const run = await db.screeningRun.update({ where: { id: next.id }, data: { status: "RUNNING", claimToken, startedAt: new Date() } });
          const stopped = await workOnRun(ctx, { ...run, claimToken });
          if (stopped) outcome.stopped += 1;
          else outcome.done += 1;
        }
      } catch (error) {
        outcome.broken += 1;
        logger.warn("Sentroweb checks failed for workspace", { workspaceId, error: errorMessage(error) });
      }
    }
  });
  return outcome;
}
