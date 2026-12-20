import { describe, expect, it } from "vitest";
import { readLocaleCode } from "@/lib/forms/settings/read-locale-code";

describe("readLocaleCode", () => {
  it.each([
    ["missing", undefined],
    ["a number", 5],
    ["a boolean", true],
    ["an array", ["en"]],
    ["null", null],
    ["an empty text", ""],
    ["a blank text", "   "],
    ["a text that is not a locale", "not a locale"],
    ["a text with an underscore", "en_US"],
  ])("gives null for %s", (_label, raw) => {
    expect(readLocaleCode(raw)).toBeNull();
  });

  it("canonicalises the case of a locale", () => {
    expect(readLocaleCode("en-sg")).toBe("en-SG");
    expect(readLocaleCode("ZH-hant")).toBe("zh-Hant");
  });

  it("trims a good value and keeps a plain code", () => {
    expect(readLocaleCode(" en ")).toBe("en");
    expect(readLocaleCode("zh")).toBe("zh");
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives null for %j", (raw) => {
    expect(readLocaleCode(raw)).toBeNull();
  });
});
