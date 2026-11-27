import { describe, expect, it } from "vitest";
import { formatRate } from "./format-rate";

describe("formatRate", () => {
  it("shows four decimals for ordinary rates", () => {
    expect(formatRate("1.52600000")).toBe("1.5260");
    expect(formatRate("0.65530799")).toBe("0.6553");
  });
  it("shows more decimals for small rates", () => {
    expect(formatRate("0.00841000")).toBe("0.008410");
    expect(formatRate("0.05")).toBe("0.05000");
  });
  it("keeps a missing inverse as a dash", () => {
    expect(formatRate(null)).toBe("—");
  });
});
