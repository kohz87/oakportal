import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { extendDayEnd } from "./extend-day-end";

describe("extendDayEnd", () => {
  it("returns the end of the Singapore day as an instant", () => {
    expect(extendDayEnd("2027-01-15").toISOString()).toBe("2027-01-15T15:59:59.999Z");
  });

  it("accepts a leap day", () => {
    expect(extendDayEnd("2028-02-29").toISOString()).toBe("2028-02-29T15:59:59.999Z");
  });

  it("refuses a day that does not exist", () => {
    expect(() => extendDayEnd("2027-02-30")).toThrow(ValidationError);
  });

  it("refuses text that is not a day", () => {
    expect(() => extendDayEnd("tomorrow")).toThrow(ValidationError);
  });
});
