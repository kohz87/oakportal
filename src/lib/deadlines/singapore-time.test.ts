
import { describe, expect, it } from "vitest";
import { singaporeDateOnlyOf } from "./singapore-date-only-of";
import { singaporeMidnight } from "./singapore-midnight";
import { addBusinessDays } from "./add-business-days";

describe("Singapore date conversion", () => {
  it("maps Singapore midnight to the instant 16:00 UTC the previous day", () => {
    expect(singaporeMidnight("2026-04-01").toISOString()).toBe("2026-03-31T16:00:00.000Z");
  });
  it("reads the Singapore calendar date of an instant", () => {
    expect(singaporeDateOnlyOf(new Date("2026-03-31T15:59:59Z"))).toBe("2026-03-31");
    expect(singaporeDateOnlyOf(new Date("2026-03-31T16:00:00Z"))).toBe("2026-04-01");
  });
  it("round-trips a calendar date", () => {
    expect(singaporeDateOnlyOf(singaporeMidnight("2028-02-29"))).toBe("2028-02-29");
  });
});

describe("addBusinessDays", () => {
  const holidays = new Set(["2026-03-31"]);
  it("skips weekends and holidays", () => {
    // Friday 27 March + 1 business day is Monday 30 March. Two business days skip the 31 March holiday.
    expect(addBusinessDays("2026-03-27", 1, holidays)).toBe("2026-03-30");
    expect(addBusinessDays("2026-03-27", 2, holidays)).toBe("2026-04-01");
    expect(addBusinessDays("2026-03-27", -1, holidays)).toBe("2026-03-26");
  });
  it("returns the input for zero", () => {
    expect(addBusinessDays("2026-03-28", 0, holidays)).toBe("2026-03-28");
  });
});
