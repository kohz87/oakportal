import { describe, expect, it } from "vitest";
import { wordTemplateOptionLabel } from "./word-template-option-label";

describe("wordTemplateOptionLabel", () => {
  it("never nests brackets", () => {
    expect(wordTemplateOptionLabel("Master Services Agreement", true)).toBe("Master Services Agreement · Word · from Oakcloud");
    expect(wordTemplateOptionLabel("Master Services Agreement", true)).not.toContain("(");
  });
  it("adds the reason a template cannot be used, and leaves a plain template alone", () => {
    expect(wordTemplateOptionLabel("Letter", true, "Its Word file hasn't been imported yet.")).toBe("Letter · Word · from Oakcloud · Its Word file hasn't been imported yet.");
    expect(wordTemplateOptionLabel("Letter", false)).toBe("Letter");
  });
});
