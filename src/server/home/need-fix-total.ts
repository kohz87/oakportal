import type { HomeItem } from "./home-item";
import { SHARED_SOURCES } from "./need-a-fix-shared-sources";

// How many things need a fix in all: the "More that need a fix" count plus the Start here item when that one is a fix
// (an overdue deadline or task, or a billing error). The headline uses this, so it matches the items on the page.
export function needFixTotal(moreCount: number, startHere: HomeItem | null): number {
  return moreCount + (startHere !== null && SHARED_SOURCES.includes(startHere.source) ? 1 : 0);
}
