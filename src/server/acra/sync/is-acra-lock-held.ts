import { ACRA_SYNC_LOCK_STALE_MS } from "./acra-sync-config";

// True when a run holds the sync lock: its heartbeat is newer than the stale window. A lock with no heartbeat, or an old one
// (the process died), is free.
export function isAcraLockHeld(heartbeatAt: Date | null | undefined, now: Date = new Date()): boolean {
  return Boolean(heartbeatAt) && now.getTime() - heartbeatAt!.getTime() < ACRA_SYNC_LOCK_STALE_MS;
}
