import { describe, expect, it } from "vitest";
import { companyBlanks } from "./company-blanks";

describe("the blanks of a company's documents together", () => {
  it("counts what is known, and calls a company complete only when every document is", () => {
    expect(companyBlanks([2, 3])).toBe(5);
    expect(companyBlanks([2, null])).toBe(2);
    expect(companyBlanks([0, 0])).toBe(0);
    expect(companyBlanks([0, null])).toBeNull();
    expect(companyBlanks([null])).toBeNull();
  });
});
