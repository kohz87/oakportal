import { describe, expect, it } from "vitest";
import { shortFilingLabel } from "./short-filing-label";

describe("shortFilingLabel", () => {
  it("shortens the four statutory filings", () => {
    expect(shortFilingLabel("SG_ECI", "Estimated Chargeable Income (ECI)")).toBe("ECI");
    expect(shortFilingLabel("SG_FORM_C", "x")).toBe("Form C");
    expect(shortFilingLabel("SG_AGM_DUE", "x")).toBe("AGM");
    expect(shortFilingLabel("SG_ANNUAL_RETURN", "x")).toBe("AR");
  });
  it("keeps the name of any other rule", () => {
    expect(shortFilingLabel("CUSTOM", "GST return")).toBe("GST return");
  });
});
