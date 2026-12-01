import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { readFyeInput } from "./read-fye-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("readFyeInput", () => {
  it("reads a chosen year end", () => {
    expect(readFyeInput(form({ fye: "3-31" }))).toEqual({ financialYearEndDay: 31, financialYearEndMonth: 3 });
  });
  it("clears the year end only when the form sent a blank choice", () => {
    expect(readFyeInput(form({ fye: "" }))).toEqual({ financialYearEndDay: null, financialYearEndMonth: null });
  });
  it("refuses a value that is not a real day and month instead of clearing the year end", () => {
    for (const bad of ["13-40", "x", "2-", "0-1", "1-32"]) {
      expect(() => readFyeInput(form({ fye: bad }))).toThrow(ValidationError);
    }
    try {
      readFyeInput(form({ fye: "13-40" }));
    } catch (err) {
      expect((err as ValidationError).fieldErrors.financialYearEndDay).toHaveLength(1);
    }
  });
  it("keeps the saved year end when the form did not send the field", () => {
    const input = readFyeInput(form({ name: "x" }));
    expect(input).toEqual({});
    expect("financialYearEndDay" in input).toBe(false);
  });
});
