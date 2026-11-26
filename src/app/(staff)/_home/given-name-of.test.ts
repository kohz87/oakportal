import { describe, expect, it } from "vitest";
import { givenNameOf } from "./given-name-of";

describe("givenNameOf", () => {
  it("takes all words but the last for three or more words", () => {
    expect(givenNameOf("Mei Ling Tan")).toBe("Mei Ling");
    expect(givenNameOf("  Mei  Ling   Tan ")).toBe("Mei Ling");
  });
  it("takes the first word otherwise", () => {
    expect(givenNameOf("Arun Pillai")).toBe("Arun");
    expect(givenNameOf("Arun")).toBe("Arun");
  });
  it("is empty without a name", () => {
    expect(givenNameOf(undefined)).toBe("");
    expect(givenNameOf("  ")).toBe("");
  });
});
