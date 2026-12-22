import { describe, expect, it } from "vitest";
import { buildAcraRow, type AcraRecord } from "./build-acra-row";

const record: AcraRecord = {
  uen: "200000001A",
  entityName: "ZZ UX TEST ONE PTE. LTD.",
  entityType: "Local company",
  entityStatus: "Live Company",
  companyTypeDescription: "na",
  registrationIncorporateDate: "2020-01-02",
  accountDueDate: "na",
  annualReturnDate: "NA",
  primarySsicCode: "62011",
  primarySsicDescription: "Software",
  secondarySsicCode: "na",
  secondarySsicDescription: "na",
  address: "na",
  postalCode: "na",
  block: "na",
  streetName: " Na ",
  levelNo: "na",
  unitNo: "na",
  buildingName: "na",
  noOfOfficers: "na",
  formerEntityName1: "na",
  uenOfAuditFirm1: "na",
  dataAsOf: "2026-12-01",
};

describe("buildAcraRow", () => {
  // Regression: only the date columns read "na" as blank, so Secondary SSIC showed "na na" and Building showed "na".
  it("reads ACRA's na as blank in every optional column", () => {
    const row = buildAcraRow(record, "/acra");
    expect(row.secondarySsicCode).toBe("");
    for (const key of ["companyTypeDescription", "address", "postalCode", "block", "streetName", "levelNo", "unitNo", "buildingName", "noOfOfficers", "formerEntityName1", "uenOfAuditFirm1"] as const) {
      expect(row[key], key).toBe("");
    }
  });

  it("keeps a real value, and a real code with an na description", () => {
    const row = buildAcraRow({ ...record, secondarySsicCode: "47111", buildingName: "Made Up Tower" }, "/acra");
    expect(row.secondarySsicCode).toBe("47111");
    expect(row.buildingName).toBe("Made Up Tower");
  });
});
