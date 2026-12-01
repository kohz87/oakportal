import { describe, expect, it } from "vitest";
import { companyFilterLabels } from "./company-filter-labels";

describe("companyFilterLabels", () => {
  it("is empty without filters", () => {
    expect(companyFilterLabels({ q: "pte", stage: undefined, mine: false })).toEqual([]);
  });
  it("names the stage and the owner filter in plain words", () => {
    expect(companyFilterLabels({ q: "", stage: "ONBOARDING", mine: true })).toEqual(["Stage: Onboarding", "My companies"]);
  });
});
