import { describe, expect, it } from "vitest";
import { cadenceLabel } from "./cadence-label";

describe("cadenceLabel", () => {
  it("names the standard cadences", () => {
    expect(cadenceLabel("ANNUALLY", null)).toBe("Annually");
    expect(cadenceLabel("SEMI_ANNUALLY", null)).toBe("Semi-annually");
  });
  it("shows the custom label for a CUSTOM cadence", () => {
    expect(cadenceLabel("CUSTOM", "Every 3 years")).toBe("Every 3 years");
    expect(cadenceLabel("CUSTOM", "  ")).toBe("Custom");
  });
  it("passes unknown codes through", () => {
    expect(cadenceLabel("WEIRD", null)).toBe("WEIRD");
  });
});
