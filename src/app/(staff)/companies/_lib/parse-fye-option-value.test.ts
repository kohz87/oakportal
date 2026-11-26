import { describe, expect, it } from "vitest";
import { parseFyeOptionValue } from "./parse-fye-option-value";

describe("parseFyeOptionValue", () => {
  it("reads month-day into day and month", () => {
    expect(parseFyeOptionValue("12-31")).toEqual({ financialYearEndDay: 31, financialYearEndMonth: 12 });
  });
  it("returns null for blank or impossible values", () => {
    expect(parseFyeOptionValue("")).toBeNull();
    expect(parseFyeOptionValue("13-1")).toBeNull();
    expect(parseFyeOptionValue("2-32")).toBeNull();
    expect(parseFyeOptionValue("31")).toBeNull();
  });
});
