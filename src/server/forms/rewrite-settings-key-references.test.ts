import { describe, expect, it } from "vitest";
import { rewriteSettingsKeyReferences } from "./rewrite-settings-key-references";

describe("rewriteSettingsKeyReferences", () => {
  it("rewrites the summary keys, column order and widths, and the PDF template", () => {
    const out = rewriteSettingsKeyReferences(
      {
        responseTable: { summaryFieldKeys: ["a", "q"], columnOrder: ["a"], columnWidths: { a: 120, q: 90 } },
        fileNaming: { pdfTemplate: "[a] answer" },
      },
      "a",
      "b",
    );
    expect(out).toEqual({
      responseTable: { summaryFieldKeys: ["b", "q"], columnOrder: ["b"], columnWidths: { b: 120, q: 90 } },
      fileNaming: { pdfTemplate: "[b] answer" },
    });
  });

  it("returns null for null settings", () => {
    expect(rewriteSettingsKeyReferences(null, "a", "b")).toBeNull();
  });

  it("leaves unrelated settings deep equal, including i18n", () => {
    const settings = { acceptingResponses: true, i18n: { defaultLocale: "en", translations: { ms: { fields: { q: { label: "Soalan" } } } } } };
    expect(rewriteSettingsKeyReferences(settings, "a", "b")).toBeNull();
    expect(rewriteSettingsKeyReferences({ ...settings, responseTable: { summaryFieldKeys: ["a"] } }, "a", "b")).toEqual({
      ...settings,
      responseTable: { summaryFieldKeys: ["b"] },
    });
  });

  it("does not touch a column named like a prefix of the key", () => {
    const out = rewriteSettingsKeyReferences({ responseTable: { columnOrder: ["full_name", "full_name_2"] } }, "full_name", "name");
    expect(out).toEqual({ responseTable: { columnOrder: ["name", "full_name_2"] } });
  });

  it("renames the question's key in each locale's field translations", () => {
    const settings = { i18n: { defaultLocale: "en", translations: { ms: { fields: { a: { label: "Soalan" }, z: { label: "Lain" } } } } } };
    expect(rewriteSettingsKeyReferences(settings, "a", "b")).toEqual({
      i18n: { defaultLocale: "en", translations: { ms: { fields: { b: { label: "Soalan" }, z: { label: "Lain" } } } } },
    });
  });
});

describe("rewriteSettingsKeyReferences and the respondent name questions", () => {
  it("follows a renamed question", () => {
    expect(rewriteSettingsKeyReferences({ respondent: { nameFieldKeys: ["old", "other"] } }, "old", "new")).toEqual({ respondent: { nameFieldKeys: ["new", "other"] } });
  });

  it("follows it in the choices a renaming has not finished replacing", () => {
    const stored = { respondent: { nameFieldKeys: [], renamingFrom: [["old", "other"]] } };
    expect(rewriteSettingsKeyReferences(stored, "old", "new")).toEqual({ respondent: { nameFieldKeys: [], renamingFrom: [["new", "other"]] } });
  });
});
