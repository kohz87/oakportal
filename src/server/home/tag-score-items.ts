import type { HomeItem } from "./home-item";
import type { ScoreWork } from "./score-work-types";

// Marks the rows that have an open Score job or a pending agent draft, so the Score tag shows on them.
export function tagScoreItems(items: HomeItem[], work: ReadonlyMap<string, ScoreWork>): HomeItem[] {
  return items.map((item) => (work.has(item.id) && !item.scoreDrafted ? { ...item, scoreDrafted: true } : item));
}
