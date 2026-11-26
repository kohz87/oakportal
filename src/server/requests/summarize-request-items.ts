import type { ItemStatus } from "./request-status-types";

export interface ItemProgress {
  received: number;
  total: number;
  percent: number;
}

// How many checklist items are received, and the percentage for the progress bar.
export function summarizeRequestItems(statuses: readonly ItemStatus[]): ItemProgress {
  const total = statuses.length;
  const received = statuses.filter((status) => status === "RECEIVED").length;
  return { received, total, percent: total === 0 ? 0 : Math.round((received / total) * 100) };
}
