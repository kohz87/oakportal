import { describe, expect, it } from "vitest";
import { readCompanyFormInput } from "./read-company-form-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("readCompanyFormInput", () => {
  it("trims text and turns blank optional fields into null", () => {
    const input = readCompanyFormInput(
      form({ name: "  Kopi Lane Holdings ", uen: "201800001K", primarySsicCode: " ", incorporationDate: "2018-05-02", fye: "12-31", ownerUserId: "" }),
    );
    expect(input).toEqual({
      name: "Kopi Lane Holdings",
      uen: "201800001K",
      entityType: "",
      status: "",
      primarySsicCode: null,
      primarySsicDescription: null,
      incorporationDate: "2018-05-02",
      financialYearEndDay: 31,
      financialYearEndMonth: 12,
      ownerUserId: null,
      registeredAddress: null,
      paidUpCapital: null,
    });
  });
  it("reads the registered address and converts paid-up capital to cents", () => {
    const input = readCompanyFormInput(
      form({ addrPostalCode: "049712", addrStreetName: "Kopi Lane", addrLevel: "03", addrUnit: "01", capShares: "100,000", capAmount: "100,000.50" }),
    );
    expect(input.registeredAddress).toEqual({
      postalCode: "049712",
      streetName: "Kopi Lane",
      block: null,
      level: "03",
      unit: "01",
      buildingName: null,
    });
    expect(input.paidUpCapital).toEqual({
      shareCapitalId: null,
      numberOfShares: "100000",
      totalValueCents: "10000050",
      currency: "SGD",
    });
  });
  it("leaves the year end empty when none is chosen", () => {
    const input = readCompanyFormInput(form({ fye: "" }));
    expect(input.financialYearEndDay).toBeNull();
    expect(input.financialYearEndMonth).toBeNull();
  });
});
