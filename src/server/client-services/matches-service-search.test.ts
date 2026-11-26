import { describe, expect, it } from "vitest";
import { matchesServiceSearch } from "./matches-service-search";

const fields = { serviceName: "Annual Accounts", companyName: "Kopi Lane Holdings Pte. Ltd.", uen: "201912345K" };

describe("matchesServiceSearch", () => {
  it("matches company name, UEN and service name, ignoring case", () => {
    expect(matchesServiceSearch("kopi lane", fields)).toBe(true);
    expect(matchesServiceSearch("2019123", fields)).toBe(true);
    expect(matchesServiceSearch("ACCOUNTS", fields)).toBe(true);
    expect(matchesServiceSearch("payroll", fields)).toBe(false);
  });

  it("matches everything when blank", () => {
    expect(matchesServiceSearch(undefined, fields)).toBe(true);
    expect(matchesServiceSearch("  ", fields)).toBe(true);
  });
});
