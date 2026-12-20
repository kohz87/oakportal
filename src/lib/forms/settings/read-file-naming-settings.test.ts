import { describe, expect, it } from "vitest";
import { readFileNamingSettings } from "@/lib/forms/settings/read-file-naming-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readFileNamingSettings", () => {
  it("gives no template when the section is missing", () => {
    expect(readFileNamingSettings({})).toEqual({ pdfTemplate: null });
  });

  it.each([
    ["a number", 5],
    ["a blank text", "   "],
    ["an array", ["x"]],
    ["null", null],
  ])("gives no template for %s", (_label, value) => {
    expect(readFileNamingSettings({ fileNaming: { pdfTemplate: value } })).toEqual({ pdfTemplate: null });
  });

  it("trims a good template and keeps a template of exactly 240", () => {
    expect(readFileNamingSettings({ fileNaming: { pdfTemplate: "  {form} {date}  " } })).toEqual({
      pdfTemplate: "{form} {date}",
    });
    expect(readFileNamingSettings({ fileNaming: { pdfTemplate: "a".repeat(240) } }).pdfTemplate).toBe("a".repeat(240));
  });

  it("cuts a template longer than 240", () => {
    expect(readFileNamingSettings({ fileNaming: { pdfTemplate: "a".repeat(241) } }).pdfTemplate).toBe("a".repeat(240));
  });

  it("ignores the old uploadTemplate key", () => {
    expect(readFileNamingSettings({ fileNaming: { uploadTemplate: "old" } })).toEqual({ pdfTemplate: null });
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives no template for %j", (raw) => {
    expect(readFileNamingSettings(deepFreeze(raw))).toEqual({ pdfTemplate: null });
  });
});
