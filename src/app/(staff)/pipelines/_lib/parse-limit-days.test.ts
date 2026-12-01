import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { parseLimitDays } from "./parse-limit-days";

describe("parseLimitDays", () => {
  it("treats blank as no limit and reads whole days", () => {
    expect(parseLimitDays("")).toBeNull();
    expect(parseLimitDays(null)).toBeNull();
    expect(parseLimitDays(" 7 ")).toBe(7);
  });

  it("refuses zero, fractions, words and more than a year", () => {
    for (const bad of ["0", "1.5", "soon", "366", "-2", "not a number"]) expect(() => parseLimitDays(bad)).toThrow(ValidationError);
  });

  it("says it once: the summary and the message under the field are the same words", () => {
    try {
      parseLimitDays("-3");
      throw new Error("should have thrown");
    } catch (err) {
      const failure = err as ValidationError;
      expect(failure.fieldErrors.limitDays).toEqual([failure.message]);
    }
  });
});
