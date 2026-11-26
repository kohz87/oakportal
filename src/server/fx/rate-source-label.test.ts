import { describe, expect, it } from "vitest";
import { rateSourceLabel } from "./rate-source-label";

describe("rateSourceLabel", () => {
  it("names each stored rate type", () => {
    expect(rateSourceLabel("MAS_DAILY_RATE")).toBe("MAS daily");
    expect(rateSourceLabel("MAS_MONTHLY_RATE")).toBe("MAS monthly");
    expect(rateSourceLabel("MANUAL_RATE")).toBe("Manual");
  });
});
