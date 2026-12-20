import { describe, expect, it } from "vitest";
import { readAppearanceSettings } from "@/lib/forms/settings/read-appearance-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = { backgroundImageUrl: null, backgroundImageOpacity: 40, panelOpacity: 100, headingColor: null };

describe("readAppearanceSettings", () => {
  it("gives the defaults when nothing is stored", () => {
    expect(readAppearanceSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["missing", undefined, 40],
    ["a numeric text", "50", 40],
    ["a boolean", true, 40],
    ["an array", [50], 40],
    ["null", null, 40],
    ["below zero, -5", -5, 0],
    ["zero", 0, 0],
    ["the middle, 12.6", 12.6, 13],
    ["fifty", 50, 50],
    ["one hundred", 100, 100],
    ["above one hundred, 140", 140, 100],
  ])("backgroundImageOpacity for %s gives %i", (_label, value, expected) => {
    const stored = value === undefined ? {} : { backgroundImageOpacity: value };
    expect(readAppearanceSettings(stored).backgroundImageOpacity).toBe(expected);
  });

  it.each([
    ["missing", undefined, 100],
    ["a numeric text", "80", 100],
    ["a boolean", false, 100],
    ["null", null, 100],
    ["below zero, -5", -5, 0],
    ["eighty", 80, 80],
    ["above one hundred, 140", 140, 100],
  ])("panelOpacity for %s gives %i", (_label, value, expected) => {
    const stored = value === undefined ? {} : { panelOpacity: value };
    expect(readAppearanceSettings(stored).panelOpacity).toBe(expected);
  });

  it.each([
    ["a long hex in upper case", "#1F3A5F", "#1F3A5F"],
    ["a long hex in lower case", "#1f3a5f", "#1F3A5F"],
    ["a long hex with spaces", " #1f3a5f ", "#1F3A5F"],
    ["a short hex", "#abc", null],
    ["a colour name", "red", null],
    ["no hash", "1F3A5F", null],
    ["a number", 123456, null],
    ["null", null, null],
  ])("headingColor for %s", (_label, value, expected) => {
    expect(readAppearanceSettings({ headingColor: value }).headingColor).toBe(expected);
  });

  it.each([
    ["a good https address", "https://example.com/a.png", "https://example.com/a.png"],
    ["a good http address", "http://example.com/a.png", "http://example.com/a.png"],
    ["a single-slash path", "/images/a.png", "/images/a.png"],
    ["a protocol-relative address", "//evil.example/a.png", null],
    ["a javascript address", "javascript:alert(1)", null],
    ["an Oakcloud storage key", "tenant/forms/x/branding/background.png", null],
    ["Oakcloud's storage route", "/api/storage/t1%2Fforms%2Fx%2Fbranding%2Fbackground-a.png", null],
    ["Oakcloud's storage route as a full address", "https://app.example.com/api/storage/t1%2Fforms%2Fx%2Fbranding%2Fbackground-a.png", null],
    ["a path with a quote", '/images/a".png', null],
    ["a blank text", "   ", null],
    ["a broken http address", "https://", null],
    ["a number", 5, null],
  ])("backgroundImageUrl for %s", (_label, value, expected) => {
    expect(readAppearanceSettings({ backgroundImageUrl: value }).backgroundImageUrl).toBe(expected);
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readAppearanceSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a record full of garbage", () => {
    const garbage = deepFreeze({ backgroundImageUrl: [], backgroundImageOpacity: "x", panelOpacity: {}, headingColor: 1 });
    expect(readAppearanceSettings(garbage)).toEqual(DEFAULTS);
  });
});
