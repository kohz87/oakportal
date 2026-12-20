import { describe, expect, it } from "vitest";
import { NATIONALITIES } from "./built-in-nationalities";

describe("NATIONALITIES", () => {
  it("no blanks or duplicates", () => {
    expect(NATIONALITIES.every((name) => name.trim() !== "")).toBe(true);
    expect(new Set(NATIONALITIES).size).toBe(NATIONALITIES.length);
  });

  it("contains Singaporean and Malaysian", () => {
    expect(NATIONALITIES).toContain("Singaporean");
    expect(NATIONALITIES).toContain("Malaysian");
  });
});
