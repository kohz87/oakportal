import { describe, expect, it } from "vitest";
import { BLANK_EXTRA_DEFAULTS, companyFormDefaults } from "./company-form-defaults";

const base = {
  uen: "202512345A",
  name: "Mei Ling Tan Consulting",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: null,
  primarySsicCode: null,
  primarySsicDescription: null,
  financialYearEndDay: null,
  financialYearEndMonth: null,
  ownerUserId: null,
};

describe("companyFormDefaults", () => {
  it("leaves unknown values blank", () => {
    expect(companyFormDefaults(base)).toEqual({
      uen: "202512345A",
      name: "Mei Ling Tan Consulting",
      entityType: "PRIVATE_LIMITED",
      status: "LIVE",
      incorporationDate: "",
      primarySsicCode: "",
      primarySsicDescription: "",
      fye: "",
      ownerUserId: "",
      ...BLANK_EXTRA_DEFAULTS,
    });
  });
  it("reads the registered address and the paid-up line", () => {
    const result = companyFormDefaults(base, {
      registeredAddress: { postalCode: "049712", streetName: "Kopi Lane", block: "8", level: "03", unit: "01", buildingName: null },
      paidUpLine: { id: "cap1", numberOfShares: "100000", totalValueCents: "10000050" },
    });
    expect(result).toMatchObject({
      addrPostalCode: "049712",
      addrStreetName: "Kopi Lane",
      addrBlock: "8",
      addrBuilding: "",
      capShares: "100000",
      capAmount: "100000.50",
      shareCapitalId: "cap1",
    });
  });
  it("reads the year end and date from the company", () => {
    const result = companyFormDefaults({ ...base, financialYearEndDay: 31, financialYearEndMonth: 12, incorporationDate: new Date("2020-06-14T04:00:00Z") });
    expect(result.fye).toBe("12-31");
    expect(result.incorporationDate).toBe("2020-06-14");
  });
});
