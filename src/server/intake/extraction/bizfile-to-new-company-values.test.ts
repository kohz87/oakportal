import { describe, expect, it } from "vitest";
import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { bizfileToNewCompanyValues } from "./bizfile-to-new-company-values";

const FULL: BizfileExtraction = {
  name: "ZZ UX TEST Holdings Pte. Ltd.",
  uen: "209912345Z",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2020-02-29",
  registrationDate: "2020-03-01",
  primarySsicCode: "62011",
  primarySsicDescription: "Example activity",
  registeredAddress: { block: "1", streetName: "Example Road", postalCode: "123456" },
};

describe("bizfileToNewCompanyValues", () => {
  it("returns every value a full reading has, with the address in full", () => {
    expect(bizfileToNewCompanyValues(FULL)).toEqual({
      name: "ZZ UX TEST Holdings Pte. Ltd.",
      uen: "209912345Z",
      entityType: "PRIVATE_LIMITED",
      status: "LIVE",
      incorporationDate: "2020-02-29",
      registrationDate: "2020-03-01",
      primarySsicCode: "62011",
      primarySsicDescription: "Example activity",
      registeredAddress: { block: "1", streetName: "Example Road", level: null, unit: null, buildingName: null, postalCode: "123456" },
    });
  });
  it("returns only name and UEN when those are all the reading has", () => {
    expect(bizfileToNewCompanyValues({ name: "ZZ UX TEST Holdings Pte. Ltd.", uen: "209912345Z" })).toEqual({
      name: "ZZ UX TEST Holdings Pte. Ltd.",
      uen: "209912345Z",
    });
  });
  it("skips null and empty values", () => {
    const values = bizfileToNewCompanyValues({ name: "ZZ UX TEST Holdings Pte. Ltd.", uen: "209912345Z", entityType: null, incorporationDate: "" });
    expect(values).not.toHaveProperty("entityType");
    expect(values).not.toHaveProperty("incorporationDate");
  });
  it("never returns a key outside the new-company fields, even when the reading carries extra keys", () => {
    const values = bizfileToNewCompanyValues({ ...FULL, directors: [{ name: "ZZ UX TEST Person" }] } as never);
    const allowed = ["name", "uen", "entityType", "status", "incorporationDate", "registrationDate", "primarySsicCode", "primarySsicDescription", "registeredAddress"];
    for (const key of Object.keys(values)) expect(allowed).toContain(key);
    expect(values).not.toHaveProperty("directors");
  });
});
