import { describe, expect, it } from "vitest";
import { readI18nTranslations } from "@/lib/forms/settings/read-i18n-translations";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readI18nTranslations", () => {
  it("gives no translations when missing", () => {
    expect(readI18nTranslations(undefined)).toEqual({});
  });

  it.each([
    ["the form title", { form: { title: "Title" } }, "title", 120],
    ["the form description", { form: { description: "Desc" } }, "description", 2000],
  ])("keeps %s and reads it trimmed and cut", (_label, shape, key, limit) => {
    const text = shape.form as Record<string, string>;
    const value = text[key];
    const good = readI18nTranslations({ zh: { form: { [key]: `  ${value}  ` } } }).zh?.form;
    expect(good).toEqual({ [key]: value });
    const long = readI18nTranslations({ zh: { form: { [key]: "a".repeat(limit + 1) } } }).zh?.form;
    expect(long).toEqual({ [key]: "a".repeat(limit) });
  });

  it.each([
    ["a number", 5],
    ["an array", []],
    ["null", null],
    ["a blank text", "   "],
  ])("drops the form title when it is %s", (_label, value) => {
    expect(readI18nTranslations({ zh: { form: { title: value }, ui: { k: "v" } } }).zh?.form).toEqual({});
  });

  it("drops a locale whose only translation is an empty ui", () => {
    expect(readI18nTranslations({ zh: { ui: { "  ": "x", k: "   " } } })).toEqual({});
  });

  it("keeps a locale that has only a ui text", () => {
    expect(readI18nTranslations({ zh: { ui: { " k ": " 提交 " } } })).toEqual({
      "zh": { form: {}, fields: {}, ui: { k: "提交" } },
    });
  });

  it("drops a locale key that does not canonicalise, and canonicalises one that does", () => {
    const read = readI18nTranslations(
      JSON.parse('{"not a locale":{"ui":{"k":"v"}},"__proto__":{"ui":{"k":"v"}},"en-sg":{"ui":{"k":"v"}}}'),
    );
    expect(Object.keys(read)).toEqual(["en-SG"]);
  });

  it("drops a translation that is not an object", () => {
    expect(readI18nTranslations({ zh: "text", ja: [1], ko: null })).toEqual({});
  });

  it("cuts a ui text at 240 and drops a blank ui key", () => {
    const read = readI18nTranslations({ zh: { ui: { k: "b".repeat(241), "   ": "x" } } });
    expect(read.zh?.ui).toEqual({ k: "b".repeat(240) });
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives no translations for %j", (raw) => {
    expect(readI18nTranslations(deepFreeze(raw))).toEqual({});
  });

  it("gives no translations for a record full of garbage", () => {
    expect(readI18nTranslations(deepFreeze({ zh: { form: 3, fields: [], ui: "x" } }))).toEqual({});
  });
});
