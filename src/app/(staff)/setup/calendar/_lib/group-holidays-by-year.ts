import type { CalendarHolidayDto } from "@/server/calendar/to-calendar-holiday-dto";

export interface HolidayYear {
  year: number;
  holidays: CalendarHolidayDto[];
}

// Holidays grouped by calendar year, earliest year first, each year in date order.
export function groupHolidaysByYear(holidays: readonly CalendarHolidayDto[]): HolidayYear[] {
  const byYear = new Map<number, CalendarHolidayDto[]>();
  for (const holiday of holidays) {
    const year = Number(holiday.date.slice(0, 4));
    const list = byYear.get(year) ?? [];
    list.push(holiday);
    byYear.set(year, list);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, list]) => ({ year, holidays: [...list].sort((x, y) => x.date.localeCompare(y.date)) }));
}
