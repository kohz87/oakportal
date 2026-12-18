import { describe, expect, it } from "vitest";
import { companyEditDefaults, type CompanyEditSource } from "./company-edit-defaults";

const complete: CompanyEditSource = {
  uen: "ZZ0000001A",
  name: "ZZ UX TEST Alpha Pte. Ltd.",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: new Date("2020-07-01T00:00:00Z"),
  primarySsicCode: "62011",
  primarySsicDescription: "Software development",
  secondarySsicCode: "62012",
  secondarySsicDescription: "Computer programming",
  financialYearEndDay: 31,
  financialYearEndMonth: 12,
};

describe("companyEditDefaults", () => {
  it("fills every edit field from a complete company", () => {
    const values = companyEditDefaults(complete, {
      registeredAddress: { postalCode: "049712", streetName: "Kopi Lane", block: "10", level: "2", unit: "03", buildingName: "Kopi Tower", country: "SINGAPORE" },
      firstFyeYear: 2020,
    });
    expect(values).toMatchObject({
      uen: "ZZ0000001A",
      name: "ZZ UX TEST Alpha Pte. Ltd.",
      primarySsicCode: "62011",
      secondarySsicCode: "62012",
      secondarySsicDescription: "Computer programming",
      incorporationDate: "2020-07-01",
      fye: "12-31",
      firstFyeYear: "2020",
      firstFyeYearOriginal: "2020",
      addrPostalCode: "049712",
      addrStreetName: "Kopi Lane",
      addrBlock: "10",
      addrLevel: "2",
      addrUnit: "03",
      addrBuilding: "Kopi Tower",
      addrCountry: "Singapore",
    });
  });

  it("turns nulls into blanks", () => {
    const values = companyEditDefaults(
      { ...complete, incorporationDate: null, primarySsicCode: null, secondarySsicDescription: null, financialYearEndDay: null, financialYearEndMonth: null },
      { registeredAddress: null, firstFyeYear: null },
    );
    expect(values.incorporationDate).toBe("");
    expect(values.primarySsicCode).toBe("");
    expect(values.secondarySsicDescription).toBe("");
    expect(values.fye).toBe("");
    expect(values.firstFyeYear).toBe("");
    expect(values.firstFyeYearOriginal).toBe("");
    expect(values.addrPostalCode).toBe("");
    expect(values.addrStreetName).toBe("");
  });

  it("shows a stored upper-case country in title case, and Singapore when none is stored", () => {
    expect(companyEditDefaults(complete, { registeredAddress: { postalCode: null, streetName: null, block: null, level: null, unit: null, buildingName: null, country: "SINGAPORE" }, firstFyeYear: null }).addrCountry).toBe("Singapore");
    expect(companyEditDefaults(complete, { registeredAddress: null, firstFyeYear: null }).addrCountry).toBe("Singapore");
  });

  it("keeps a year end of 29 February as the option value it was stored as", () => {
    expect(companyEditDefaults({ ...complete, financialYearEndDay: 29, financialYearEndMonth: 2 }, { firstFyeYear: null }).fye).toBe("2-29");
  });

  it("has no owner or capital keys", () => {
    const keys = Object.keys(companyEditDefaults(complete, { firstFyeYear: null }));
    expect(keys).not.toContain("ownerUserId");
    expect(keys).not.toContain("paidUpCapital");
    expect(keys.some((key) => key.startsWith("cap"))).toBe(false);
  });
});
