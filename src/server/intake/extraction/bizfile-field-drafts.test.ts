import { describe, expect, it } from "vitest";
import { COMPANY_ADDRESS_KEY } from "../appliers/field-keys";
import { buildBizfileFieldDrafts, type CompanySnapshot } from "./bizfile-field-drafts";
import { bizfileExtractionSchema } from "./bizfile-extraction-schema";
import { buildBizfileFlags } from "./bizfile-flags";

const CURRENT: CompanySnapshot = {
  name: "Kopi Lane Holdings Pte. Ltd.",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2018-06-01",
  registrationDate: null,
  primarySsicCode: "62010",
  primarySsicDescription: "Computer programming",
  registeredAddress: { block: "12", streetName: "Kopi Lane", level: "03", unit: "01", buildingName: null, postalCode: "049483" },
};

describe("buildBizfieldDrafts", () => {
  it("makes no drafts when the BizFile matches the record", () => {
    const drafts = buildBizfileFieldDrafts(
      { name: "Kopi Lane Holdings Pte. Ltd.", entityType: "PRIVATE_LIMITED", incorporationDate: "2018-06-01", registeredAddress: { block: "12", streetName: "Kopi Lane", level: "03", unit: "01", buildingName: null, postalCode: "049483" } },
      CURRENT,
    );
    expect(drafts).toEqual([]);
  });

  it("drafts only the values that differ, with the current value beside the incoming one", () => {
    const drafts = buildBizfileFieldDrafts({ name: "Kopi Lane Pte. Ltd.", registrationDate: "2018-06-02" }, CURRENT);
    expect(drafts).toEqual([
      { fieldKey: "company.name", label: "Company name", currentValue: "Kopi Lane Holdings Pte. Ltd.", incomingValue: "Kopi Lane Pte. Ltd." },
      { fieldKey: "company.registrationDate", label: "Registration date", currentValue: null, incomingValue: "2018-06-02" },
    ]);
  });

  it("drafts the registered address as one field when any part differs", () => {
    const drafts = buildBizfileFieldDrafts(
      { registeredAddress: { block: "14", streetName: "Kopi Lane", level: null, unit: null, buildingName: null, postalCode: "049483" } },
      CURRENT,
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].fieldKey).toBe(COMPANY_ADDRESS_KEY);
    expect(drafts[0].currentValue).toEqual(CURRENT.registeredAddress);
  });

  it("does not draft values the BizFile leaves out", () => {
    expect(buildBizfileFieldDrafts({ name: null, status: null }, CURRENT)).toEqual([]);
  });
});

describe("buildBizfileFlags", () => {
  it("flags a UEN that differs from the company", () => {
    const flags = buildBizfileFlags({ extractedUen: "201900001Z", companyUen: "201812345K", otherCompanyName: null });
    expect(flags).toHaveLength(1);
    expect(flags[0]).toMatch(/not this company's UEN/);
  });

  it("flags a UEN already held by another company as a possible duplicate", () => {
    const flags = buildBizfileFlags({ extractedUen: "201900001Z", companyUen: "201900001Z", otherCompanyName: "Harbourline Logistics Pte. Ltd." });
    expect(flags).toEqual(["This UEN is already on another company in this workspace: Harbourline Logistics Pte. Ltd.. Possible duplicate."]);
  });
});

describe("BizFile SSIC code", () => {
  it("keeps a five-digit code and drops anything else", () => {
    expect(bizfileExtractionSchema.parse({ primarySsicCode: "62011" }).primarySsicCode).toBe("62011");
    for (const bad of ["6201", "62O11", "620111", "", "S1234567D"]) expect(bizfileExtractionSchema.parse({ primarySsicCode: bad }).primarySsicCode).toBeNull();
    expect(bizfileExtractionSchema.parse({ primarySsicCode: null }).primarySsicCode).toBeNull();
  });
});
