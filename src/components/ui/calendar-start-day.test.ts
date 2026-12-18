import { describe, expect, it } from "vitest";
import { calendarStartDay } from "./calendar-start-day";

const TODAY = "2026-12-18";

describe("calendarStartDay", () => {
  it("opens on a readable day in the box", () => {
    expect(calendarStartDay("2026-12-05", TODAY)).toBe("2026-12-05");
  });
  it("opens on today when the box is empty, unreadable or in year 500", () => {
    expect(calendarStartDay("", TODAY)).toBe(TODAY);
    expect(calendarStartDay("banana", TODAY)).toBe(TODAY);
    expect(calendarStartDay("0500-01-01", TODAY)).toBe(TODAY);
  });
  it("keeps the start day inside the bounds", () => {
    expect(calendarStartDay("2026-12-05", TODAY, "2026-12-10")).toBe("2026-12-10");
    expect(calendarStartDay("", TODAY, undefined, "2026-12-01")).toBe("2026-12-01");
  });
});
