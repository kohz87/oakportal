import type { FormPage } from "./plan-form-pages";

// The page to show for ?page=. A missing or hidden page moves to the next visible page, else the previous one. A page past
// the first active stop opens the stop page instead (stopIndex -1 means there is no stop).
export function pickCurrentPage(pages: readonly FormPage[], requestedKey: string | null, stopIndex: number): number {
  let index = requestedKey === null ? 0 : pages.findIndex((page) => page.key === requestedKey);
  if (index < 0) index = 0;
  if (!pages[index]?.visible) {
    const after = pages.findIndex((page, at) => at >= index && page.visible);
    if (after >= 0) {
      index = after;
    } else {
      let before = -1;
      for (let at = index - 1; at >= 0; at -= 1) {
        if (pages[at].visible) {
          before = at;
          break;
        }
      }
      index = before >= 0 ? before : 0;
    }
  }
  if (stopIndex >= 0 && index > stopIndex) return stopIndex;
  return index;
}
