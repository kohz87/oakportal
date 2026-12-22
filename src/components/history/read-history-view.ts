import { firstParam } from "@/lib/url/first-param";
import { readPage } from "@/lib/url/read-page";
import type { HistoryView } from "./history-types";
import { VERSIONS_PER_PAGE } from "./versions-per-page";

// What a history page shows, from its address. numbers are the kept versions, newest first. With nothing (or nonsense) asked it is the
// version before the current one, compared with the current one, so opening History shows the last change. Null when there are none.
export function readHistoryView(numbers: readonly number[], current: number, params: Record<string, string | string[] | undefined>): HistoryView | null {
  const newest = numbers[0];
  if (newest === undefined) return null;
  const asked = (name: string) => {
    const text = firstParam(params[name]) ?? "";
    return /^\d{1,9}$/.test(text) && numbers.includes(Number(text)) ? Number(text) : null;
  };
  const now = numbers.includes(current) ? current : newest;
  const selected = asked("version") ?? numbers.find((number) => number < now) ?? now;
  return {
    selected,
    compared: asked("with") ?? now,
    page: params.page === undefined ? Math.floor(numbers.indexOf(selected) / VERSIONS_PER_PAGE) + 1 : readPage(params.page),
    show: firstParam(params.show) === "list" ? "list" : "compare",
  };
}
