import type { FormPage } from "./plan-form-pages";

// The next or previous visible page after or before `from` (which may itself be hidden), or null at either end.
export function neighbourPage(pages: readonly FormPage[], from: number, direction: "next" | "back"): number | null {
  const step = direction === "next" ? 1 : -1;
  for (let at = from + step; at >= 0 && at < pages.length; at += step) {
    if (pages[at].visible) return at;
  }
  return null;
}
