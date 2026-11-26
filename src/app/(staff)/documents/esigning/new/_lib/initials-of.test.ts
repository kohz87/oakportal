import { describe, expect, it } from "vitest";
import { initialsOf } from "./initials-of";

describe("initialsOf", () => {
  it("takes the first letter of the first two words", () => {
    expect(initialsOf("Mei Ling Tan")).toBe("ML");
  });

  it("skips an honorific", () => {
    expect(initialsOf("Dr. Arjun Pillai")).toBe("AP");
  });

  it("copes with one word and with blanks", () => {
    expect(initialsOf("Ravi")).toBe("R");
    expect(initialsOf("   ")).toBe("");
  });
});
