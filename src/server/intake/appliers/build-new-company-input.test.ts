import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { buildNewCompanyInput } from "./build-new-company-input";
import type { FieldForApply } from "./intake-applier";

function accepted(fieldKey: string, incomingValue: unknown): FieldForApply {
  return { id: fieldKey, fieldKey, incomingValue: incomingValue as FieldForApply["incomingValue"] };
}

describe("buildNewCompanyInput", () => {
  it("maps accepted newCompany fields to the createCompany input, with the year end split into day and month", () => {
    const input = buildNewCompanyInput([
      accepted("newCompany.name", "Kopi Lane Holdings Pte. Ltd."),
      accepted("newCompany.uen", "202312345M"),
      accepted("newCompany.financialYearEnd", { day: 31, month: 12 }),
      accepted("newCompany.reason", "Client asked us to set up the file."),
    ]);
    expect(input).toEqual({
      name: "Kopi Lane Holdings Pte. Ltd.",
      uen: "202312345M",
      financialYearEndDay: 31,
      financialYearEndMonth: 12,
    });
  });

  it("never builds party rows or reads the proposal's changes, so a forged officer field is ignored", () => {
    const input = buildNewCompanyInput([
      accepted("newCompany.name", "Kopi Lane Holdings Pte. Ltd."),
      accepted("newCompany.uen", "202312345M"),
      accepted("newCompany.officers", [{ name: "Forged Officer", idNumber: "S1234567A" }]),
    ]);
    expect(input).not.toHaveProperty("officers");
    expect(input).not.toHaveProperty("shareholders");
    expect(input).not.toHaveProperty("charges");
  });

  it("refuses when the name or the UEN was not accepted", () => {
    expect(() => buildNewCompanyInput([accepted("newCompany.uen", "202312345M")])).toThrow(ValidationError);
    expect(() => buildNewCompanyInput([accepted("newCompany.name", "Kopi Lane Pte. Ltd.")])).toThrow(
      "Accept the company name and UEN to create the company.",
    );
  });
});
