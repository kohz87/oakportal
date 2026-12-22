import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { copyTemplateName } from "./copy-template-name";

describe("copyTemplateName", () => {
  it("puts Copy of before the name", () => {
    expect(copyTemplateName("ZZ UX TEST Appointment of director")).toBe("Copy of ZZ UX TEST Appointment of director");
  });

  it("a name of any length gives a name the template column holds, starting with the original's own words", () => {
    fc.assert(fc.property(fc.string({ unit: "grapheme", minLength: 1, maxLength: 210 }), (name) => {
      const copy = copyTemplateName(name);
      expect(copy.length).toBeLessThanOrEqual(200);
      expect(copy.isWellFormed()).toBe(true);
      expect(("Copy of " + name).startsWith(copy)).toBe(true);
      if (name.length <= 192) expect(copy).toBe(("Copy of " + name).trimEnd());
    }), { numRuns: 500 });
  });

  it("does not cut an emoji in half at the limit", () => {
    expect(copyTemplateName("x".repeat(191) + "😀")).toBe("Copy of " + "x".repeat(191));
  });
});
