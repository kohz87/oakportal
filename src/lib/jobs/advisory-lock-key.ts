import { createHash } from "node:crypto";

// The 32-bit key Postgres sees for a job's advisory lock name.
export function advisoryLockKey(name: string): number {
  return createHash("sha256").update(name).digest().readInt32BE(0);
}
