import { describe, expect, it } from "vitest";
import { parseRateFilters } from "./parse-rate-filters";

describe("parseRateFilters", () => {
  it("keeps valid values", () => {
    expect(parseRateFilters({ currency: "usd", source: "MANUAL", from: "2026-11-01", to: "2026-11-30", q: " eur ", view: "latest" })).toEqual({
      q: "eur",
      view: "latest",
      currency: "USD",
      source: "MANUAL",
      from: "2026-11-01",
      to: "2026-11-30",
      rangeMessage: null,
    });
  });

  it("drops invalid values and takes the first of a repeated key", () => {
    expect(parseRateFilters({ currency: ["US", "EUR"], source: "BOGUS", from: "1 Nov", to: undefined })).toEqual({
      q: "",
      view: "all",
      currency: "",
      source: "ALL",
      from: "",
      to: "",
      rangeMessage: null,
    });
  });

  it("drops a reversed range and says why", () => {
    expect(parseRateFilters({ from: "2026-12-01", to: "2026-01-01" })).toMatchObject({
      from: "",
      to: "",
      rangeMessage: "The To date can't be before the From date.",
    });
  });
});
