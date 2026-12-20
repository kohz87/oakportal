import { db } from "@/lib/db/client";
import { advisoryLockKey } from "./advisory-lock-key";

// True when some session holds the advisory lock of this name (taken by withAdvisoryLock; a job's lock is "job:<name>").
// The lock lives as long as the running process's connection, so a held lock means the run is alive.
// withAdvisoryLock takes the one-argument (bigint) form, which pg_locks shows with objsubid 1: classid holds the high 32 bits of the key
// and objid the low 32 bits. The key is signed, so a negative key has classid 4294967295; the shift-and-or puts the halves back together.
export async function isAdvisoryLockHeld(name: string): Promise<boolean> {
  const key = advisoryLockKey(name);
  const rows = await db.$queryRaw<{ held: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM pg_locks
      WHERE locktype = 'advisory' AND granted AND objsubid = 1
        AND ((classid::bigint << 32) | objid::bigint) = ${key}::bigint
        AND database = (SELECT oid FROM pg_database WHERE datname = current_database())
    ) AS held`;
  return rows[0]?.held === true;
}
