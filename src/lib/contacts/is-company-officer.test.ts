import { describe, expect, it } from "vitest";
import { isCompanyOfficer } from "./is-company-officer";

describe("isCompanyOfficer", () => {
  it("treats a UEN-marked officer as a company even with a plain name", () => {
    expect(isCompanyOfficer({ name: "Kopi Services", identificationType: "UEN" })).toBe(true);
  });

  it("treats a name ending in a company suffix as a company when no ID type is set", () => {
    expect(isCompanyOfficer({ name: "Kopi Audit LLP", identificationType: null })).toBe(true);
    expect(isCompanyOfficer({ name: "Kopi Secretarial Pte. Ltd.", identificationType: null })).toBe(true);
    expect(isCompanyOfficer({ name: "Kopi Holdings Limited", identificationType: null })).toBe(true);
  });

  it("knows the endings the list label keeps", () => {
    for (const name of ["Kopi Audit PLC", "Kopi Capital LP", "Kopi Treuhand GmbH", "Kopi Partners, Incorporated"]) {
      expect(isCompanyOfficer({ name, identificationType: null })).toBe(true);
    }
  });

  it("treats a person as a person", () => {
    expect(isCompanyOfficer({ name: "Mei Ling Tan", identificationType: "NRIC" })).toBe(false);
    expect(isCompanyOfficer({ name: "Maria Co", identificationType: null })).toBe(false);
    expect(isCompanyOfficer({ name: "Ravi Kumar" })).toBe(false);
  });
});
