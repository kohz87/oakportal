import { describe, expect, it } from "vitest";
import { preferredRateType } from "./preferred-rate-type";

describe("preferredRateType", () => {
  it("maps each preference to its stored rate type", () => {
    expect(preferredRateType("MAS_MONTHLY")).toBe("MAS_MONTHLY_RATE");
    expect(preferredRateType("MAS_DAILY")).toBe("MAS_DAILY_RATE");
  });
});
