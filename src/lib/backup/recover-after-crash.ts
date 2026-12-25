import { setTimeout as wait } from "node:timers/promises";
import { logger } from "@/lib/log/logger";
import { MINUTE_MS } from "@/lib/time/ms-constants";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { failInterruptedBackups } from "./fail-interrupted-backups";

const TRIES = 5;

// Called once when the staff server starts. Taking the install-wide import lock clears the restoring marker of a restore that was cut
// off, so the workspace can be written again. Never cleared without the lock: a restore may be running in another process. The database
// can hold the lock of a server that was killed a little longer, so a lock that is taken is tried again for a few minutes. Then the
// backups that were cut off are marked as failed. A failure is logged and never stops the server.
export async function recoverAfterCrash(waitMs: number = MINUTE_MS): Promise<void> {
  try {
    for (let tries = 1; tries <= TRIES; tries++) {
      const lock = await acquireInstallImportLock();
      if (lock) {
        await lock.release();
        break;
      }
      if (tries < TRIES) await wait(waitMs, undefined, { ref: false });
    }
    const marked = await failInterruptedBackups();
    if (marked > 0) logger.warn("Backups that were cut off were marked as failed", { count: marked });
  } catch (err) {
    logger.error("Clean-up after a stopped server failed", { reason: err instanceof Error ? err.message : "unknown" });
  }
}
