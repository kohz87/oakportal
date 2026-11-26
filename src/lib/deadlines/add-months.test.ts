
import { describe, expect, it } from "vitest";
import { addMonthsClamped } from "./add-months-clamped";
import { addMonthsMonthEnd } from "./add-months-month-end";

describe("addMonthsClamped", () => {
  it("clamps the day to the target month", () => {
    expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsClamped("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsClamped("2026-06-30", 7)).toBe("2027-01-30");
  });
  it("moves backwards across a year boundary", () => {
    expect(addMonthsClamped("2026-03-31", -3)).toBe("2025-12-31");
  });
});

describe("addMonthsMonthEnd", () => {
  it("keeps a month-end source on the month end (ECI: 30 Sep + 3 = 31 Dec)", () => {
    expect(addMonthsMonthEnd("2026-09-30", 3)).toBe("2026-12-31");
    expect(addMonthsMonthEnd("2026-03-31", 3)).toBe("2026-06-30");
  });
  it("maps 30 June + 7 months to 31 January, where clamping gives 30 January", () => {
    expect(addMonthsMonthEnd("2026-06-30", 7)).toBe("2027-01-31");
  });
  it("maps 31 August + 6 months to the last day of February", () => {
    expect(addMonthsMonthEnd("2026-08-31", 6)).toBe("2027-02-28");
  });
  it("keeps 29 February in a leap year as month end", () => {
    expect(addMonthsMonthEnd("2028-02-29", 12)).toBe("2029-02-28");
    expect(addMonthsMonthEnd("2027-02-28", 12)).toBe("2028-02-29");
  });
  it("clamps a source that is not a month end exactly like addMonthsClamped", () => {
    expect(addMonthsMonthEnd("2026-01-30", 1)).toBe("2026-02-28");
  });
});
