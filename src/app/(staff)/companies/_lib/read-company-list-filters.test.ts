import { describe, expect, it } from "vitest";
import { readCompanyListFilters } from "./read-company-list-filters";

describe("readCompanyListFilters", () => {
  it("reads q, stage and owner from the URL", () => {
    expect(readCompanyListFilters({ q: "  Kopi ", stage: "dormant", owner: "me" })).toEqual({
      q: "Kopi",
      stage: "DORMANT",
      mine: true,
    });
  });
  it("uses the first value of a repeated parameter and defaults the rest", () => {
    expect(readCompanyListFilters({ q: ["a", "b"] })).toEqual({ q: "a", stage: undefined, mine: false });
    expect(readCompanyListFilters({})).toEqual({ q: "", stage: undefined, mine: false });
  });
});
