import { createHash } from "node:crypto";

// The Postgres advisory lock key for the one import or preview that may run on this install at a time.
export function importLockKey(): number {
  return createHash("sha256").update("oakcloud-import:install").digest().readInt32BE(0);
}
