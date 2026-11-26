import { describe, expect, it } from "vitest";
import { assessmentYearKey } from "./assessment-year-key";
import { financialPeriodKey } from "./financial-period-key";

describe("period keys", () => {
  it("keys a financial period by its end date", () => {
    expect(financialPeriodKey("2026-05-31")).toBe("FY2026-05-31");
  });

  it("keys a year of assessment", () => {
    expect(assessmentYearKey(2027)).toBe("YA2027");
  });
});
