import { describe, expect, it } from "vitest";
import { financialYearEndInYear } from "./financial-year-end-in-year";

describe("financialYearEndInYear", () => {
  it("returns the FYE day in the given year", () => {
    expect(financialYearEndInYear(2026, 5, 31)).toBe("2026-05-31");
    expect(financialYearEndInYear(2026, 6, 30)).toBe("2026-06-30");
  });

  it("keeps a 29 February FYE a month end in common and leap years", () => {
    expect(financialYearEndInYear(2027, 2, 29)).toBe("2027-02-28");
    expect(financialYearEndInYear(2028, 2, 29)).toBe("2028-02-29");
  });
});
