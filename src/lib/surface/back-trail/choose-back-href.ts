import { safeNextPath } from "@/lib/surface/safe-next-path";
import { previousHref } from "./previous-href";
import type { TrailEntry } from "./types";

/**
 * Where a Back button on `path` leads: a usable ?back= in the address (`search`), else the page before this one in the
 * trail, else `fallback` (the parent page). Another site, or the page itself, is never used.
 */
export function chooseBackHref({ search, trail, path, fallback }: { search: string; trail: readonly TrailEntry[]; path: string; fallback: string }): string {
  const asked = new URLSearchParams(search).get("back");
  if (asked && safeNextPath(asked) === asked && asked.split(/[?#]/)[0] !== path) {
    // The page's own address may add the row to return to (#row-…): when it is the same place, it is the better one.
    const place = (href: string): string => {
      const [beforeHash = ""] = href.split("#");
      const [base = "", query = ""] = beforeHash.split("?");
      return base + "?" + new URLSearchParams(query).toString();
    };
    return place(asked) === place(fallback) ? fallback : asked;
  }
  return previousHref(trail, path) ?? fallback;
}
