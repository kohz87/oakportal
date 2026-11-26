import type { BusinessHoliday } from "@/generated/prisma/client";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

export type CalendarHolidayDto = {
  id: string;
  date: string;
  name: string;
  description: string | null;
  sourceType: string;
  sourceProvider: string | null;
  sourceImportedAt: Date | null;
};

// Holiday as the calendar screens show it: the date is the Singapore calendar day.
export function toCalendarHolidayDto(row: BusinessHoliday): CalendarHolidayDto {
  return {
    id: row.id,
    date: storedDayKey(row.date),
    name: row.name,
    description: row.description,
    sourceType: row.sourceType,
    sourceProvider: row.sourceProvider,
    sourceImportedAt: row.sourceImportedAt,
  };
}
