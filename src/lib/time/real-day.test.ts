import { describe, expect, it } from "vitest";
import { realDay } from "./real-day";

describe("realDay", () => {
  it("takes a day of the calendar, a leap day too", () => {
    expect(realDay("2026-12-31")?.toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(realDay("2028-02-29")).not.toBeNull();
  });
  it.each(["2026-02-31", "2026-02-29", "2026-04-31", "2026-13-01", "2026-00-10", "2026-01-00", "soon", ""])("refuses %s", (day) => {
    expect(realDay(day)).toBeNull();
  });
});
