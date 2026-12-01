import { formatDayKey } from "@/lib/time/format-day-key";
import type { HomeItem } from "./home-item";

export interface DayGroup {
  dayKey: string;
  label: string;
  items: HomeItem[];
}

// Groups rows by their day, earliest day first. Rows with no day are left out.
export function groupItemsByDay(items: readonly HomeItem[]): DayGroup[] {
  const byDay = new Map<string, HomeItem[]>();
  for (const item of items) {
    if (item.dayKey === null) continue;
    const list = byDay.get(item.dayKey) ?? [];
    list.push(item);
    byDay.set(item.dayKey, list);
  }
  return [...byDay.keys()].sort().map((dayKey) => ({
    dayKey,
    label: formatDayKey(dayKey),
    items: byDay.get(dayKey) ?? [],
  }));
}
