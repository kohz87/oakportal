import { describe, expect, it } from "vitest";
import { readAiParsingSettings } from "@/lib/forms/settings/read-ai-parsing-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = { enabled: false, customContext: null };

describe("readAiParsingSettings", () => {
  it("gives the defaults when the section is missing", () => {
    expect(readAiParsingSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["the text true", "true"],
    ["a number 1", 1],
    ["null", null],
  ])("keeps parsing off for enabled as %s", (_label, value) => {
    expect(readAiParsingSettings({ aiParsing: { enabled: value } }).enabled).toBe(false);
  });

  it("turns parsing on only when stored true", () => {
    expect(readAiParsingSettings({ aiParsing: { enabled: true } }).enabled).toBe(true);
    expect(readAiParsingSettings({ aiParsing: { enabled: false } }).enabled).toBe(false);
  });

  it.each([
    ["a number", 5],
    ["a blank text", "   "],
    ["an array", ["x"]],
    ["null", null],
  ])("gives no context for %s", (_label, value) => {
    expect(readAiParsingSettings({ aiParsing: { customContext: value } }).customContext).toBeNull();
  });

  it("trims a good context", () => {
    expect(readAiParsingSettings({ aiParsing: { customContext: " Made-up note. " } }).customContext).toBe("Made-up note.");
  });

  it("keeps a context of exactly 10000 and cuts a longer one", () => {
    expect(readAiParsingSettings({ aiParsing: { customContext: "a".repeat(10000) } }).customContext).toBe("a".repeat(10000));
    expect(readAiParsingSettings({ aiParsing: { customContext: "a".repeat(10001) } }).customContext).toBe("a".repeat(10000));
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readAiParsingSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a section full of garbage", () => {
    expect(readAiParsingSettings(deepFreeze({ aiParsing: { enabled: "yes", customContext: {} } }))).toEqual(DEFAULTS);
  });
});
