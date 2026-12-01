import { describe, expect, it } from "vitest";
import { createCompanySchema, updateCompanySchema } from "./schemas";

const base = { uen: "202699001K", name: "Kopi Lane Holdings" };

describe("SSIC codes", () => {
  it("accepts exactly five digits, or nothing", () => {
    for (const ok of ["62011", undefined, null, "", "  "]) {
      expect(createCompanySchema.safeParse({ ...base, primarySsicCode: ok }).success).toBe(true);
    }
  });
  it("refuses letters and the wrong length, with a message for the field", () => {
    for (const bad of ["abc", "6201", "620111", "62O11", "6 2011"]) {
      const result = createCompanySchema.safeParse({ ...base, primarySsicCode: bad });
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["primarySsicCode"]);
    }
    expect(updateCompanySchema.safeParse({ companyId: "c1", secondarySsicCode: "abc" }).success).toBe(false);
    expect(updateCompanySchema.safeParse({ companyId: "c1", secondarySsicCode: "56101" }).success).toBe(true);
  });
});

describe("company name length", () => {
  it("allows 200 characters and refuses 201", () => {
    expect(createCompanySchema.safeParse({ ...base, name: "a".repeat(200) }).success).toBe(true);
    expect(createCompanySchema.safeParse({ ...base, name: "a".repeat(201) }).success).toBe(false);
  });
});
