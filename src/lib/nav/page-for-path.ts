import { normalizePath } from "./normalize-path";
import { PAGES } from "./pages";
import type { NavPage } from "./types";

function segments(path: string): string[] {
  return path.split("/").filter((s) => s !== "");
}

/** Number of literal (non-bracket) segments when the pattern matches, otherwise null. */
function matchScore(pattern: string, pathname: string): number | null {
  const pat = segments(pattern);
  const got = segments(pathname);
  if (pat.length !== got.length) return null;
  let literals = 0;
  for (let i = 0; i < pat.length; i++) {
    const seg = pat[i] ?? "";
    if (seg.startsWith("[") && seg.endsWith("]")) continue;
    if (seg !== got[i]) return null;
    literals++;
  }
  return literals;
}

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
