import type { HomeItem } from "./home-item";

// The rows Need a fix shows: the first `limit` in order, except that the duplicated-charges row (a billing problem that blocks
// invoicing) is always one of them. When it would have been cut, it takes the last place.
export function pickNeedAFixRows(items: readonly HomeItem[], limit: number): HomeItem[] {
  const rows = items.slice(0, limit);
  const duplicate = items.find((item) => item.source === "duplicate-charge");
  if (!duplicate || rows.includes(duplicate) || limit < 1) return rows;
  return [...rows.slice(0, limit - 1), duplicate];
}
