import { describe, expect, it } from "vitest";
import { calendarHref } from "./calendar-href";

describe("calendarHref", () => {
  it("links to a calendar", () => {
    expect(calendarHref("cal1")).toBe("/setup/calendar?calendar=cal1");
  });
  it("adds the holiday year", () => {
    expect(calendarHref("cal1", 2027)).toBe("/setup/calendar?calendar=cal1&year=2027");
  });
});
