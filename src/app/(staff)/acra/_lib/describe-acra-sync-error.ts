import type { AcraSyncSnapshot } from "./describe-acra-sync";
import { describeAcraRefusal } from "./describe-acra-refusal";
import { isAcraSyncRunning } from "./is-acra-sync-running";

// The last sync error in plain words for the note under the table, or null when the last sync did not fail or a new sync is running.
// Only people who can press Sync now are told to; the others are told to ask an admin. The text saved by the sync is one of its fixed messages.
// A run refused for a drop in records says how many records each side had, and points to "Accept the smaller register" (Sync now alone is refused again).
export function describeAcraSyncError(state: AcraSyncSnapshot | null, canSync: boolean, now: Date = new Date()): string | null {
  const error = state?.lastError?.trim();
  if (!error || isAcraSyncRunning(state, now)) return null;
  const refusal = describeAcraRefusal(state);
  if (refusal) {
    return (
      "The last sync did not finish: " + error + (/[.!?]$/.test(error) ? "" : ".") + " " + refusal + " The earlier records are kept. " +
      (canSync ? "If the smaller register is right, use Accept the smaller register." : "Ask an admin to check it and accept the smaller register.")
    );
  }
  return (
    "The last sync did not finish: " + error + (/[.!?]$/.test(error) ? "" : ".") + " The earlier records are kept. " +
    (canSync ? "Try Sync now again." : "Ask an admin to run Sync now again.")
  );
}
