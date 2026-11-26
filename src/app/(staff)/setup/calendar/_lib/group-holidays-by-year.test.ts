import { describe, expect, it } from "vitest";
import type { CalendarHolidayDto } from "@/server/calendar/to-calendar-holiday-dto";
import { groupHolidaysByYear } from "./group-holidays-by-year";

function holiday(date: string, name: string): CalendarHolidayDto {
  return { id: name, date, name, description: null, sourceType: "EXTERNAL", sourceProvider: null, sourceImportedAt: null };
}

describe("groupHolidaysByYear", () => {
  it("groups by year, earliest first, in date order", () => {
    const groups = groupHolidaysByYear([
      holiday("2027-01-01", "New Year"),
      holiday("2026-12-25", "Christmas"),
      holiday("2026-01-01", "New Year 2026"),
    ]);
    expect(groups.map((group) => group.year)).toEqual([2026, 2027]);
    expect(groups[0].holidays.map((h) => h.date)).toEqual(["2026-01-01", "2026-12-25"]);
  });
  it("gives no groups for no holidays", () => {
    expect(groupHolidaysByYear([])).toEqual([]);
  });
});
