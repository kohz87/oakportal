import { describe, expect, it } from "vitest";
import { splitPhone } from "./split-phone";

describe("splitPhone", () => {
  it("splits a stored value with a space", () => {
    expect(splitPhone("+65 91234567", "+65")).toEqual({ code: "+65", number: "91234567" });
  });

  it("splits a value with no space after the code", () => {
    expect(splitPhone("+6591234567", "+65")).toEqual({ code: "+65", number: "91234567" });
  });

  it("uses the default code when there is no code", () => {
    expect(splitPhone("91234567", "+65")).toEqual({ code: "+65", number: "91234567" });
  });

  it("splits a longer listed code", () => {
    expect(splitPhone("+44 7700 900000", "+65")).toEqual({ code: "+44", number: "7700 900000" });
  });

  it("keeps an unlisted code as read", () => {
    expect(splitPhone("+999 123", "+65")).toEqual({ code: "+999", number: "123" });
  });

  it("reads a non-string as blank", () => {
    expect(splitPhone(12, "+65")).toEqual({ code: "+65", number: "" });
  });
});
