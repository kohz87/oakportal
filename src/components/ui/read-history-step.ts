import { HISTORY_STEP } from "./history-step";

// The number of the history entry with this state; null when it has none.
export function readHistoryStep(state: unknown): number | null {
  const step = typeof state === "object" && state !== null ? (state as Record<string, unknown>)[HISTORY_STEP] : null;
  return typeof step === "number" ? step : null;
}
