import { describe, expect, it } from "vitest";
import { companyLimitProblem } from "./company-limit-problem";

describe("companyLimitProblem", () => {
  it("says how many to remove once a fifth template lowers the limit", () => {
    expect(companyLimitProblem(25, 4)).toBeNull();
    expect(companyLimitProblem(25, 5)).toBe("A batch holds up to 20 companies with these templates. Remove 5 in Shared setup.");
  });
});
