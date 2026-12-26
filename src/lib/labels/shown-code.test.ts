import { describe, expect, it } from "vitest";
import { shownCode } from "./shown-code";

describe("shownCode", () => {
  it("names a section by the word people read, in every way a stored name is written", () => {
    expect(["partials", "partial", "PARTIAL_CREATED", "TemplatePartial", "TemplatePartialVersion.settings", "sowPartialId", "clauseVersions"].map(shownCode)).toEqual([
      "sections", "section", "SECTION_CREATED", "TemplateSection", "TemplateSectionVersion.settings", "sowSectionId", "sectionVersions",
    ]);
  });
  it("leaves every other stored name as it is", () => {
    for (const code of ["companies", "ESIGNING_LINK_COPIED", "DocumentTemplate", "impartial", ""]) expect(shownCode(code)).toBe(code);
  });
});
