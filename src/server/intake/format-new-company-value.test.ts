import { describe, expect, it } from "vitest";
import { formatIntakeFieldValue } from "./format-intake-field-value";

describe("a proposed company's grouped values", () => {
  it("shows the year end and the paid-up capital, which read Not on file before", () => {
    expect(formatIntakeFieldValue("newCompany.financialYearEnd", { day: 31, month: 12 })).toBe("31 Dec");
    expect(formatIntakeFieldValue("newCompany.paidUpCapital", { numberOfShares: "1000", totalValueCents: "100000", currency: "SGD" })).toBe("1,000 shares, S$1,000.00");
    expect(formatIntakeFieldValue("newCompany.paidUpCapital", { numberOfShares: 1234567, totalValueCents: 50, currency: "USD" })).toBe("1,234,567 shares, USD 0.50");
  });
  it("leaves every other value as it was", () => {
    expect(formatIntakeFieldValue("newCompany.registeredAddress", { block: "12", streetName: "Kopi Lane", postalCode: "049483" })).toBe("12, Kopi Lane, Singapore 049483");
    expect(formatIntakeFieldValue("newCompany.financialYearEnd", null)).toBe("Not on file");
  });
});
