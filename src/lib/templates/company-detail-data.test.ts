import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CompanyDetailSnapshot } from "./build-template-data-types";
import { companyDetailData } from "./company-detail-data";

const NONE: CompanyDetailSnapshot = { gstNumber: null, gstRegistrationDate: null, primaryActivity: null, secondaryActivity: null, auditorName: null, auditorAddress: null, shareClasses: [], directorsFees: [], latestYearEnd: null };
const years = ["2023-12-31", "2024-12-31", "2025-12-31"];

describe("companyDetailData", () => {
  it("prints the directors' fees of the year asked for and never another year's", () => {
    fc.assert(
      fc.property(fc.subarray(years), fc.constantFrom(null, ...years), fc.constantFrom(undefined, null, ...years), (kept, latestYearEnd, asked) => {
        const directorsFees = kept.map((yearEnd) => ({ yearEnd, cents: Number(yearEnd.slice(0, 4)) * 100, currency: "SGD" }));
        const wanted = asked === undefined ? latestYearEnd : asked;
        const expected = wanted && kept.includes(wanted) ? "S$" + wanted.slice(0, 1) + "," + wanted.slice(1, 4) + ".00" : null;
        expect(companyDetailData({ ...NONE, directorsFees, latestYearEnd }, asked).directorsFees).toBe(expected);
      }),
    );
  });

  it("prints share classes on one line, with their currency", () => {
    const shareClasses = [{ shareClass: "ORDINARY", shares: BigInt(100000), cents: 10000000, currency: "SGD" }, { shareClass: "PREFERENCE", shares: BigInt(1), cents: 500, currency: "USD" }];
    expect(companyDetailData({ ...NONE, shareClasses }).shareClasses).toBe("Ordinary: 100,000 shares (S$100,000.00); Preference: 1 share (USD 5.00)");
  });

  it("gives null for everything a company has no record of", () => {
    expect(Object.values(companyDetailData(NONE)).every((value) => value === null)).toBe(true);
    expect(Object.values(companyDetailData(undefined)).every((value) => value === null)).toBe(true);
  });
});
