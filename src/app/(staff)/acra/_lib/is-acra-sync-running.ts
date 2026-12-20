import { isAcraLockHeld } from "@/server/acra/sync/is-acra-lock-held";
import type { AcraSyncSnapshot } from "./describe-acra-sync";

// True while a sync is running: its heartbeat is fresh. The sync's own lock uses the same rule, so a run that died shows as running for at most 15 minutes.
export function isAcraSyncRunning(state: AcraSyncSnapshot | null, now: Date = new Date()): boolean {
  return isAcraLockHeld(state?.lockHeartbeatAt, now);
}
