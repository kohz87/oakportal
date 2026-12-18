import { describe, expect, it } from "vitest";
import { formerNamePeriodText } from "./former-name-period-text";

describe("formerNamePeriodText", () => {
  it("reads from and to for a known period, day first", () => {
    expect(formerNamePeriodText({ effectiveFrom: "2020-01-10", effectiveTo: "2026-03-05" })).toBe("10 Jan 2020 to 5 Mar 2026");
  });

  it("reads until the end date when the start is not known", () => {
    expect(formerNamePeriodText({ effectiveFrom: "2026-03-05", effectiveTo: "2026-03-05" })).toBe("until 5 Mar 2026");
  });

  it("reads to now for a name with no end", () => {
    expect(formerNamePeriodText({ effectiveFrom: "2020-01-10", effectiveTo: null })).toBe("10 Jan 2020 to now");
  });

  it("says the date is not recorded for a name kept without any date", () => {
    expect(formerNamePeriodText({ effectiveFrom: "1900-01-01", effectiveTo: "1900-01-01" })).toBe("date not recorded");
    expect(formerNamePeriodText({ effectiveFrom: new Date("1900-01-01T00:00:00Z"), effectiveTo: new Date("1900-01-01T00:00:00Z") })).toBe("date not recorded");
  });
});
