import { describe, expect, it } from "vitest";
import { rateTypesMatching } from "./rate-types-matching";

describe("rateTypesMatching", () => {
  it("finds the sources whose name holds the text", () => {
    expect(rateTypesMatching("mas")).toEqual(["MAS_DAILY_RATE", "MAS_MONTHLY_RATE"]);
    expect(rateTypesMatching(" Manual ")).toEqual(["MANUAL_RATE"]);
    expect(rateTypesMatching("daily")).toEqual(["MAS_DAILY_RATE"]);
  });
  it("finds none for blank or unrelated text", () => {
    expect(rateTypesMatching("  ")).toEqual([]);
    expect(rateTypesMatching("usd")).toEqual([]);
  });
});
