import type { HomeItem } from "./home-item";
import { rankStartHere } from "./rank-start-here";

// The single most urgent candidate, or null when there is none.
export function pickStartHere(items: readonly HomeItem[]): HomeItem | null {
  return rankStartHere(items)[0] ?? null;
}
