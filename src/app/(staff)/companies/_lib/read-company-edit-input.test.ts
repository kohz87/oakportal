import { describe, expect, it } from "vitest";
import { readCompanyEditInput } from "./read-company-edit-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const base = {
  name: "ZZ UX TEST Alpha Pte. Ltd.",
  uen: "ZZ0000001A",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2020-07-01",
  fye: "12-31",
  primarySsicCode: "62011",
  primarySsicDescription: "Software development",
  addrPostalCode: "049712",
  addrStreetName: "Kopi Lane",
};

describe("readCompanyEditInput", () => {
  // Regression: a save from the edit form must never clear the owner or the paid-up capital, even when junk is posted under those names.
  it("never sets the owner or paid-up capital keys, even when those fields are posted", () => {
    const input = readCompanyEditInput(form({ ...base, ownerUserId: "ZZ-USER-1", capAmount: "1", capShares: "1", shareCapitalId: "ZZ-CAP-1" }));
    expect(Object.keys(input)).not.toContain("ownerUserId");
    expect(Object.keys(input)).not.toContain("paidUpCapital");
  });

  it("reads the secondary SSIC and turns a blank one into null", () => {
    expect(readCompanyEditInput(form({ ...base, secondarySsicCode: "62012", secondarySsicDescription: "Computer programming" }))).toMatchObject({
      secondarySsicCode: "62012",
      secondarySsicDescription: "Computer programming",
    });
    expect(readCompanyEditInput(form({ ...base, secondarySsicCode: "", secondarySsicDescription: "" }))).toMatchObject({
      secondarySsicCode: null,
      secondarySsicDescription: null,
    });
  });

  it("turns a blank address into null", () => {
    expect(readCompanyEditInput(form({ name: "ZZ UX TEST Alpha Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE" })).registeredAddress).toBeNull();
  });

  it("does not read the UEN", () => {
    expect(Object.keys(readCompanyEditInput(form({ ...base, uen: "ZZ0000009Z" })))).not.toContain("uen");
  });

  it("sends the first financial year only when the typed year changed", () => {
    expect(readCompanyEditInput(form({ ...base, firstFyeYear: "2021", firstFyeYearOriginal: "2020" }))).toMatchObject({ firstFinancialYear: 2021 });
    expect(readCompanyEditInput(form({ ...base, firstFyeYear: "2020", firstFyeYearOriginal: "2020" }))).not.toHaveProperty("firstFinancialYear");
  });
});
