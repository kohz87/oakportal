import { describe, expect, it } from "vitest";
import { readI18nSettings } from "@/lib/forms/settings/read-i18n-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = { defaultLocale: "en", enabledLocales: ["en"], allowLocaleSwitch: true, translations: {} };

describe("readI18nSettings", () => {
  it("gives English only when the section is missing", () => {
    expect(readI18nSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["a number", 5],
    ["a blank text", "  "],
    ["a text that is not a locale", "not a locale"],
    ["null", null],
    ["an array", ["zh"]],
  ])("falls back to en for defaultLocale %s", (_label, value) => {
    expect(readI18nSettings({ i18n: { defaultLocale: value } }).defaultLocale).toBe("en");
  });

  it("canonicalises defaultLocale", () => {
    expect(readI18nSettings({ i18n: { defaultLocale: "en-sg" } }).defaultLocale).toBe("en-SG");
  });

  it("puts the default locale first, then the other enabled locales in stored order", () => {
    expect(readI18nSettings({ i18n: { enabledLocales: ["zh"] } }).enabledLocales).toEqual(["en", "zh"]);
    expect(readI18nSettings({ i18n: { enabledLocales: ["zh", "ja"] } }).enabledLocales).toEqual(["en", "zh", "ja"]);
    expect(readI18nSettings({ i18n: { enabledLocales: ["zh", "en"] } }).enabledLocales).toEqual(["en", "zh"]);
  });

  it("puts a non-English default first, even when the list does not name it", () => {
    expect(readI18nSettings({ i18n: { defaultLocale: "zh", enabledLocales: ["en"] } }).enabledLocales).toEqual(["zh", "en"]);
  });

  it("drops a listed locale that does not canonicalise and dedupes after canonicalising", () => {
    expect(readI18nSettings({ i18n: { enabledLocales: ["not a locale", "en-SG", "en-sg", 4] } }).enabledLocales).toEqual([
      "en",
      "en-SG",
    ]);
  });

  it.each([
    ["a text", "zh"],
    ["a number", 3],
    ["null", null],
  ])("gives English only when enabledLocales is %s", (_label, value) => {
    expect(readI18nSettings({ i18n: { enabledLocales: value } }).enabledLocales).toEqual(["en"]);
  });

  it("adds every translated locale to the enabled list", () => {
    const read = readI18nSettings({ i18n: { translations: { ja: { ui: { k: "v" } } } } });
    expect(read.enabledLocales).toEqual(["en", "ja"]);
    expect(Object.keys(read.translations)).toEqual(["ja"]);
  });

  it("does not enable a locale whose translation was dropped", () => {
    expect(readI18nSettings({ i18n: { translations: { zh: { ui: {} } } } }).enabledLocales).toEqual(["en"]);
  });

  it("keeps allowLocaleSwitch false, and gives true for any other value", () => {
    expect(readI18nSettings({ i18n: { allowLocaleSwitch: false } }).allowLocaleSwitch).toBe(false);
    expect(readI18nSettings({ i18n: { allowLocaleSwitch: true } }).allowLocaleSwitch).toBe(true);
    expect(readI18nSettings({ i18n: { allowLocaleSwitch: "no" } }).allowLocaleSwitch).toBe(true);
    expect(readI18nSettings({ i18n: { allowLocaleSwitch: 0 } }).allowLocaleSwitch).toBe(true);
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readI18nSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a section full of garbage", () => {
    const garbage = deepFreeze({ i18n: { defaultLocale: {}, enabledLocales: {}, allowLocaleSwitch: null, translations: [] } });
    expect(readI18nSettings(garbage)).toEqual(DEFAULTS);
  });
});
