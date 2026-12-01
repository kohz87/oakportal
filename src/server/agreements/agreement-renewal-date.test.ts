import { describe, expect, it } from "vitest";
import { agreementRenewalDate } from "./agreement-renewal-date";

describe("agreementRenewalDate", () => {
  it("adds the term to the effective date", () => {
    expect(agreementRenewalDate("2026-11-18", 12)).toBe("2027-11-18");
    expect(agreementRenewalDate("2026-01-31", 1)).toBe("2026-02-28");
  });
  it("is empty until the agreement has an effective date", () => {
    expect(agreementRenewalDate(null, 12)).toBeNull();
  });
});
