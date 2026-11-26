import { describe, expect, it } from "vitest";
import { buildCompaniesHref } from "./build-companies-href";

describe("buildCompaniesHref", () => {
  it("returns the bare list when no filter is set", () => {
    expect(buildCompaniesHref({ q: "", stage: undefined, mine: false })).toBe("/companies");
  });
  it("writes every set filter in lower case where needed", () => {
    expect(buildCompaniesHref({ q: "Harbour", stage: "ACTIVE", mine: true })).toBe(
      "/companies?q=Harbour&stage=active&owner=me",
    );
  });
});
