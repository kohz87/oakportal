import { createHash } from "node:crypto";
import { db } from "@/lib/db/client";

// Upper bound for the interactive transaction that holds the session lock while fn runs.
const LOCK_HOLD_TIMEOUT_MS = 2 * 60 * 60 * 1000;

export type AdvisoryLockResult<T> = { ran: true; value: T } | { ran: false };

// The lock is session-level, so the try and the unlock must use the same connection.
// An interactive transaction pins one connection for the whole call.
export async function withAdvisoryLock<T>(
  name: string,
  fn: () => Promise<T>,
): Promise<AdvisoryLockResult<T>> {
  const key = createHash("sha256").update(name).digest().readInt32BE(0);
  return db.$transaction(
    async (tx): Promise<AdvisoryLockResult<T>> => {
      const rows = await tx.$queryRaw<Array<{ locked: boolean }>>`SELECT pg_try_advisory_lock(${key}::integer) AS locked`;
      if (!rows[0]?.locked) return { ran: false };
      try {
        const value = await fn();
        return { ran: true, value };
      } finally {
        await tx.$queryRaw`SELECT pg_advisory_unlock(${key}::integer)`;
      }
    },
    { timeout: LOCK_HOLD_TIMEOUT_MS },
  );
}
