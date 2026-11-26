import type { BusinessCalendar, BusinessHoliday } from "@/generated/prisma/client";
import { toCalendarHolidayDto, type CalendarHolidayDto } from "./to-calendar-holiday-dto";

export type CalendarDto = {
  id: string;
  name: string;
  jurisdictionCode: string;
  timeZone: string;
  weekendDays: number[];
  revision: number;
  isActive: boolean;
  archivedAt: Date | null;
  holidays: CalendarHolidayDto[];
};

export function toCalendarDto(calendar: BusinessCalendar, holidays: BusinessHoliday[] = []): CalendarDto {
  return {
    id: calendar.id,
    name: calendar.name,
    jurisdictionCode: calendar.jurisdictionCode,
    timeZone: calendar.timeZone,
    weekendDays: [...calendar.weekendDays],
    revision: calendar.revision,
    isActive: calendar.isActive,
    archivedAt: calendar.archivedAt,
    holidays: holidays.map(toCalendarHolidayDto),
  };
}
