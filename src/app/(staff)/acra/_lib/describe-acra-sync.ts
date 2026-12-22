import { formatDateTime } from "@/lib/time/format";
import { describeAcraDataAsOf } from "./describe-acra-data-as-of";
import { isAcraSyncRunning } from "./is-acra-sync-running";

export interface AcraSyncSnapshot {
  collectionLastUpdatedAt?: string | null;
  lastStartedAt?: Date | null;
  lockHeartbeatAt?: Date | null;
  lastCompletedAt: Date | null;
  entityCount: number;
  lastError: string | null;
  /** How many companies the last finished sync changed; null before the first count or when that update failed. */
  companiesUpdated?: number | null;
  /** The drops of a run refused for a drop in records, as saved by the sync (see describeAcraRefusal). */
  refusedDrops?: unknown;
}

// The sync line under the ACRA page title: running since, or when the last sync finished, the day of the data and the entity count.
// "Never synced" until a sync has completed.
export function describeAcraSync(state: AcraSyncSnapshot | null, now: Date = new Date()): string {
  const running = isAcraSyncRunning(state, now) ? "Sync running since " + formatDateTime((state!.lastStartedAt ?? state!.lockHeartbeatAt)!) : "";
  if (!state || !state.lastCompletedAt) return running || "Never synced";
  const asOf = describeAcraDataAsOf(state.collectionLastUpdatedAt);
  const count = state.companiesUpdated;
  const updated = typeof count === "number" ? " · " + count.toLocaleString("en-SG") + (count === 1 ? " company" : " companies") + " updated" : "";
  const last =
    "Last finished " + formatDateTime(state.lastCompletedAt) + (asOf ? " · data as of " + asOf : "") + " · " + state.entityCount.toLocaleString("en-SG") + " entities" + updated;
  return running ? running + " · " + last : last;
}
