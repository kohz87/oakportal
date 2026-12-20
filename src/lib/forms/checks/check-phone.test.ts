import { describe, expect, it } from "vitest";
import { checkPhone } from "./check-phone";

const MESSAGE = "Enter a phone number with 6 to 15 digits.";

describe("checkPhone", () => {
  it("accepts spaced and bracketed numbers", () => {
    expect(checkPhone("+65 9123 4567")).toBeNull();
    expect(checkPhone("(02) 1234 5678")).toBeNull();
    expect(checkPhone("6591234567")).toBeNull();
  });

  it("refuses too few digits", () => {
    expect(checkPhone("12345")).toBe(MESSAGE);
    expect(checkPhone("+65")).toBe(MESSAGE);
  });

  it("refuses too many digits", () => {
    expect(checkPhone("1234567890123456")).toBe(MESSAGE);
  });

  it("refuses letters and a plus that is not first", () => {
    expect(checkPhone("abc")).toBe(MESSAGE);
    expect(checkPhone("65 +91234567")).toBe(MESSAGE);
  });

  it("passes blank text", () => {
    expect(checkPhone("")).toBeNull();
  });

  it("holds the number after the country code to 6 digits too", () => {
    expect(checkPhone("+65 1234")).toBe("Enter a phone number with 6 to 15 digits.");
    expect(checkPhone("+65 123456")).toBeNull();
  });
});
