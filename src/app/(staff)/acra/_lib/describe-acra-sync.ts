import { formatDateTime } from "@/lib/time/format";

export interface AcraSyncSnapshot {
  lastCompletedAt: Date | null;
  entityCount: number;
  lastError: string | null;
}

// The sync line under the ACRA page title. "Never synced" until a sync has completed.
export function describeAcraSync(state: AcraSyncSnapshot | null): string {
  if (!state || !state.lastCompletedAt) return "Never synced";
  const base = "Last synced " + formatDateTime(state.lastCompletedAt) + " · " + String(state.entityCount) + " entities";
  return state.lastError ? base + " · last sync failed" : base;
}
