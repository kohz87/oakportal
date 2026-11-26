import type { HomeItem } from "./home-item";
import { startHerePriority } from "./start-here-priority";

// Sorts candidates for Start here: source priority, then the oldest day first (no day last), then id.
// Returns a new array and does not mutate the input.
export function rankStartHere(items: readonly HomeItem[]): HomeItem[] {
  return [...items].sort((a, b) => {
    const byPriority = startHerePriority(a.source) - startHerePriority(b.source);
    if (byPriority !== 0) return byPriority;
    if (a.dayKey !== b.dayKey) {
      if (a.dayKey === null) return 1;
      if (b.dayKey === null) return -1;
      return a.dayKey < b.dayKey ? -1 : 1;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
