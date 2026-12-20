import { describe, expect, it } from "vitest";
import { readI18nFieldTranslations } from "@/lib/forms/settings/read-i18n-field-translations";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const TEXT_ROWS: Array<[string, number]> = [
  ["label", 1000],
  ["placeholder", 500],
  ["subtext", 10000],
  ["helpText", 2000],
];

describe("readI18nFieldTranslations", () => {
  it("gives no fields when missing", () => {
    expect(readI18nFieldTranslations(undefined)).toEqual({});
  });

  it.each(TEXT_ROWS)("%s: missing, wrong type, too long and good values", (key, limit) => {
    const read = (field: unknown) => readI18nFieldTranslations({ q1: field }).q1?.[key as "label"];
    expect(readI18nFieldTranslations({ q1: {} })).toEqual({});
    for (const bad of [5, true, [], {}, null]) expect(read({ [key]: bad })).toBeUndefined();
    expect(read({ [key]: "a".repeat(limit) })).toBe("a".repeat(limit));
    expect(read({ [key]: "a".repeat(limit + 1) })).toBe("a".repeat(limit));
    expect(read({ [key]: "  Hello  " })).toBe("Hello");
  });

  it("keeps the first 500 options and drops the rest", () => {
    const options = Array.from({ length: 501 }, (_, i) => `o${i}`);
    const read = readI18nFieldTranslations({ q1: { options } }).q1?.options;
    expect(read).toHaveLength(500);
    expect(read?.[499]).toBe("o499");
  });

  it.each([
    ["a text", "a"],
    ["a number", 5],
    ["null", null],
  ])("gives no options when options is %s", (_label, value) => {
    expect(readI18nFieldTranslations({ q1: { label: "L", options: value } }).q1).toEqual({ label: "L" });
  });

  it("reads each option: text trimmed, blank text kept as an empty slot, junk as an empty slot", () => {
    const options = [" Yes ", "   ", 7, null, ["x"], { label: " Y ", bodyHtml: "<p>b</p>" }, { bodyHtml: "" }, {}];
    expect(readI18nFieldTranslations({ q1: { options } }).q1?.options).toEqual([
      "Yes",
      "",
      "",
      "",
      "",
      { label: "Y", bodyHtml: "<p>b</p>" },
      {},
      {},
    ]);
  });

  it("cuts an option label at 5000 and a bodyHtml at 10000", () => {
    const options = [{ label: "a".repeat(5001), bodyHtml: "b".repeat(10001) }];
    expect(readI18nFieldTranslations({ q1: { options } }).q1?.options).toEqual([
      { label: "a".repeat(5000), bodyHtml: "b".repeat(10000) },
    ]);
  });

  it("trims a field key, and drops a blank key and the __proto__ key", () => {
    const fields = JSON.parse('{" q1 ":{"label":"A"}," ":{"label":"B"},"__proto__":{"label":"C"}}');
    expect(readI18nFieldTranslations(fields)).toEqual({ q1: { label: "A" } });
  });

  it("drops a field with nothing left", () => {
    expect(readI18nFieldTranslations({ q1: { label: "   " }, q2: { label: "Kept" } })).toEqual({ q2: { label: "Kept" } });
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives no fields for %j", (raw) => {
    expect(readI18nFieldTranslations(deepFreeze(raw))).toEqual({});
  });

  it("gives no fields for a record full of garbage", () => {
    expect(readI18nFieldTranslations(deepFreeze({ q1: 5, q2: [], q3: { label: 3 } }))).toEqual({});
  });
});
