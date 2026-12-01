import { describe, expect, it } from "vitest";
import { formatRate } from "./format-rate";

describe("formatRate", () => {
  it("shows six decimals, and more for a very small rate", () => {
    expect(formatRate("1.52600000")).toBe("1.526000");
    expect(formatRate("0.65530799")).toBe("0.655308");
    expect(formatRate("0.00841000")).toBe("0.008410");
    expect(formatRate("0.00007200")).toBe("0.00007200");
    expect(formatRate("0.00008473")).toBe("0.00008473");
  });
  it("shows the inverse with four decimals", () => {
    expect(formatRate("11792.48170000", 4)).toBe("11792.4817");
    expect(formatRate("0.78540000", 4)).toBe("0.7854");
  });
  it("keeps a missing inverse as a dash", () => {
    expect(formatRate(null)).toBe("—");
  });
});
