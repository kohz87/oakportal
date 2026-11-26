import { describe, expect, it } from "vitest";
import { firstFieldError } from "./first-field-error";

describe("firstFieldError", () => {
  it("returns the first message of the first field that has one", () => {
    const errors = { name: ["Too short"], uen: ["Enter a valid UEN."] };
    expect(firstFieldError(errors, ["uen", "name"])).toBe("Enter a valid UEN.");
    expect(firstFieldError(errors, ["status"])).toBeUndefined();
    expect(firstFieldError(undefined, ["name"])).toBeUndefined();
  });
});
