import { describe, expect, it } from "vitest";
import { joinPhone } from "./join-phone";

describe("joinPhone", () => {
  it("keeps a number that already starts with its own country code", () => {
    expect(joinPhone("+65", "+6591234567")).toBe("+6591234567");
  });

  it("gives blank text for a blank number", () => {
    expect(joinPhone("+65", "  ")).toBe("");
  });

  it("joins the code and the number with a space", () => {
    expect(joinPhone("+65", "9123 4567")).toBe("+65 9123 4567");
  });
});
