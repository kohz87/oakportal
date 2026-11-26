import { describe, expect, it } from "vitest";
import { parseRateFilters } from "./parse-rate-filters";

describe("parseRateFilters", () => {
  it("keeps valid values", () => {
    expect(parseRateFilters({ currency: "usd", source: "MANUAL", from: "2026-11-01", to: "2026-11-30" })).toEqual({
      currency: "USD",
      source: "MANUAL",
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("drops invalid values and takes the first of a repeated key", () => {
    expect(parseRateFilters({ currency: ["US", "EUR"], source: "BOGUS", from: "1 Nov", to: undefined })).toEqual({
      currency: "",
      source: "ALL",
      from: "",
      to: "",
    });
  });
});
