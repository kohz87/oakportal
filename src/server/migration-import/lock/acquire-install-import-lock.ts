import { clearStaleRestoreMarkers } from "@/lib/backup/restore/clear-stale-restore-markers";
import { db } from "@/lib/db/client";
import { deferred } from "./deferred";
import { importLockKey } from "./import-lock-key";

// Long enough for the largest real import. The lock also ends if the process dies, because the connection closes.
const LOCK_HOLD_MS = 24 * 60 * 60 * 1000;

export type InstallImportLock = { release: () => Promise<void> };

// Takes the install-wide import lock without waiting. Returns null when another import or preview holds it.
// The lock is a session advisory lock held on one pinned connection (an interactive transaction) until release().
export async function acquireInstallImportLock(): Promise<InstallImportLock | null> {
  const key = importLockKey();
  const acquired = deferred<boolean>();
  const released = deferred<void>();
  const held = db.$transaction(
    async (tx) => {
      const rows = await tx.$queryRaw<Array<{ locked: boolean }>>`SELECT pg_try_advisory_lock(${key}::integer) AS locked`;
      const locked = rows[0]?.locked === true;
      acquired.resolve(locked);
      if (!locked) return;
      try {
        await released.promise;
      } finally {
        await tx.$queryRaw`SELECT pg_advisory_unlock(${key}::integer)`;
      }
    },
    { timeout: LOCK_HOLD_MS, maxWait: 10_000 },
  );
  held.catch((err: unknown) => acquired.reject(err));
  const isLocked = await acquired.promise;
  if (!isLocked) {
    await held;
    return null;
  }
  // Holding the lock means no restore is running, so a restoring marker still set is a crashed restore's.
  await clearStaleRestoreMarkers();
  return {
    release: async () => {
      released.resolve();
      await held;
    },
  };
}
