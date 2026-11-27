import { describe, expect, it } from "vitest";
import { weekdayDueLabel } from "./weekday-due-label";

const NOW = new Date("2026-11-27T04:00:00.000Z");

describe("weekdayDueLabel", () => {
  it("shows the weekday with the date and no year in the current year", () => {
    expect(weekdayDueLabel(new Date("2026-11-26T00:00:00.000Z"), NOW)).toBe("Thu 26 Nov");
    expect(weekdayDueLabel(new Date("2026-12-01T00:00:00.000Z"), NOW)).toBe("Tue 1 Dec");
  });
  it("adds the year when it is not the current one", () => {
    expect(weekdayDueLabel(new Date("2027-01-07T00:00:00.000Z"), NOW)).toBe("Thu 7 Jan 2027");
  });
});
