import type { HomeItem } from "./home-item";
import type { ScoreWork } from "./score-work-types";

// Marks the rows that have a pending agent draft, so the Score tag shows on them, and gives the others their open Score job, so the tag
// can follow it.
export function tagScoreItems(items: HomeItem[], work: ReadonlyMap<string, ScoreWork>): HomeItem[] {
  return items.map((item) => {
    const own = work.get(item.id);
    if (!own || item.scoreDrafted) return item;
    return own.draft ? { ...item, scoreDrafted: true } : own.job ? { ...item, scoreJob: own.job } : item;
  });
}
