import { describe, expect, it } from "vitest";
import { periodLabel } from "./period-label";

describe("periodLabel", () => {
  it("shows the year of assessment for tax filings", () => {
    expect(periodLabel("FY2025-03-31", 2026, "SG_ECI")).toBe("YA 2026");
  });
  it("shows FY and the year for other filings", () => {
    expect(periodLabel("FY2024-08-31", 2025, "SG_AGM_DUE")).toBe("FY 2024");
  });
  it("reads a YA period key when the year of assessment is missing", () => {
    expect(periodLabel("YA2025", null, "SG_FORM_C")).toBe("YA 2025");
  });
  it("reads the year from a yearly cycle key", () => {
    expect(periodLabel("ANNUALLY:2025-01-01", null, "SG_AGM_DUE")).toBe("FY 2025");
  });
  it("keeps an unknown key and dashes a missing one", () => {
    expect(periodLabel("2026-Q1", null, null)).toBe("2026-Q1");
    expect(periodLabel(null, null, null)).toBe("—");
  });
});
