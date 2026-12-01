import { describe, expect, it } from "vitest";
import { addShareholderSchema } from "./schemas";

const base = { companyId: "c1", name: "Priya Menon", numberOfShares: "1000" };

describe("addShareholderSchema percentage held", () => {
  it("accepts 0 to 100 with up to two decimals, or nothing", () => {
    for (const ok of ["0", "25.5", "99.99", "100", "100.00", undefined, null]) {
      expect(addShareholderSchema.safeParse({ ...base, percentageHeld: ok }).success).toBe(true);
    }
  });
  it("refuses more than 100, with a message for the field", () => {
    for (const bad of ["150", "100.01", "101"]) {
      const result = addShareholderSchema.safeParse({ ...base, percentageHeld: bad });
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path.join("."))).toContain("percentageHeld");
      expect(result.error?.issues.map((issue) => issue.message)).toEqual(["Enter a percentage from 0 to 100."]);
    }
  });
  it("refuses text and negative numbers", () => {
    for (const bad of ["abc", "-5", "12.345", "1,5", "1000"]) {
      const result = addShareholderSchema.safeParse({ ...base, percentageHeld: bad });
      expect(result.success).toBe(false);
      expect(result.error?.issues).toHaveLength(1);
    }
  });
});
