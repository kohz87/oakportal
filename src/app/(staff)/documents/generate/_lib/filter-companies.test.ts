import { describe, expect, it } from "vitest";
import { filterCompanies } from "./filter-companies";
import type { WizardCompany } from "./wizard-types";

const COMPANIES: WizardCompany[] = [
  { id: "c1", name: "ZZ UX TEST Alpha Pte Ltd", uen: "201900001A" },
  { id: "c2", name: "ZZ UX TEST Beta Pte Ltd", uen: "201900002B" },
  { id: "c3", name: "ZZ UX TEST Gamma Holdings", uen: "201900003C" },
];

describe("filterCompanies", () => {
  it("matches by name, without case", () => {
    expect(filterCompanies(COMPANIES, "gamma", [], false).map((c) => c.id)).toEqual(["c3"]);
  });

  it("matches by UEN", () => {
    expect(filterCompanies(COMPANIES, " 201900002b ", [], false).map((c) => c.id)).toEqual(["c2"]);
  });

  it("matches all for a blank search", () => {
    expect(filterCompanies(COMPANIES, "   ", [], false).map((c) => c.id)).toEqual(["c1", "c2", "c3"]);
  });

  it("shows only the selected companies when asked", () => {
    expect(filterCompanies(COMPANIES, "", ["c1", "c3"], true).map((c) => c.id)).toEqual(["c1", "c3"]);
  });

  it("applies the search within the selected companies", () => {
    expect(filterCompanies(COMPANIES, "beta", ["c1", "c3"], true)).toEqual([]);
  });
});
