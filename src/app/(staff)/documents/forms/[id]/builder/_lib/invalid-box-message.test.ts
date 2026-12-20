import { describe, expect, it } from "vitest";
import { invalidBoxMessage } from "./invalid-box-message";

describe("invalidBoxMessage", () => {
  it("says a number is too small or too large", () => {
    expect(invalidBoxMessage({ type: "number", min: "3", validity: { rangeUnderflow: true } })).toBe("Use a number of at least 3.");
    expect(invalidBoxMessage({ type: "number", max: "9", validity: { rangeOverflow: true } })).toBe("Use a number of at most 9.");
  });
  it("says a date is outside its limits", () => {
    expect(invalidBoxMessage({ type: "date", min: "2027-01-01", validity: { rangeUnderflow: true } })).toBe("Pick a date on or after 2027-01-01.");
  });
  it("falls back to the star message for an empty required box", () => {
    expect(invalidBoxMessage({ type: "text", validity: {} })).toBe("Fill in the box that is marked with a star.");
  });
});
