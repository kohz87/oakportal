import { describe, expect, it } from "vitest";
import { periodLabel } from "./period-label";

describe("periodLabel", () => {
  it("shows the year of assessment for tax filings", () => {
    expect(periodLabel("FY2025-03-31", 2026, "SG_ECI")).toBe("YA 2026");
  });
  it("shows FY and the year for other filings", () => {
    expect(periodLabel("FY2024-08-31", 2025, "SG_AGM_DUE")).toBe("FY 2024");
  });
  it("keeps an unknown key and dashes a missing one", () => {
    expect(periodLabel("2026-Q1", null, null)).toBe("2026-Q1");
    expect(periodLabel(null, null, null)).toBe("—");
  });
});
