import { describe, expect, it } from "vitest";
import { companyLimit } from "./company-limit";

describe("companyLimit", () => {
  it("is 25 for up to four templates, then 100 divided by the templates", () => {
    expect(companyLimit(0)).toBe(25);
    expect(companyLimit(1)).toBe(25);
    expect(companyLimit(4)).toBe(25);
    expect(companyLimit(5)).toBe(20);
    expect(companyLimit(20)).toBe(5);
  });
});
