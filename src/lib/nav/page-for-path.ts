import { matchScore } from "./match-score";
import { normalizePath } from "./normalize-path";
import { PAGES } from "./pages";
import type { NavPage } from "./types";

/** The page whose path matches, preferring the most literal segments (so /documents/esigning/new beats [id]). */
export function pageForPath(pathname: string): NavPage | null {
  const target = normalizePath(pathname);
  let best: NavPage | null = null;
  let bestScore = -1;
  for (const page of PAGES) {
    const score = matchScore(page.path, target);
    if (score !== null && score > bestScore) {
      best = page;
      bestScore = score;
    }
  }
  return best;
}
