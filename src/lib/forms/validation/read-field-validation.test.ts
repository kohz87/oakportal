import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// Every key of LIVE-KEYS "Field validation keys" (names only, copied from the list in the Scratch note).
const LIVE_KEYS = [
  "maxLength",
  "infoInlineCard",
  "tooltipEnabled",
  "choiceInlineRight",
  "infoShowInPdf",
  "tooltipMode",
  "infoBackgroundColor",
  "tooltipInfoBackgroundColor",
  "layoutBreakBefore",
  "min",
  "repeatMinItems",
  "repeatAddLabel",
  "maxDate",
  "minDate",
  "maxFileSizeMb",
  "allowedMimeTypes",
  "faqDefaultState",
  "faqSearchEnabled",
  "splitPhoneCountryCode",
  "phoneDefaultCountryCode",
  "defaultValue",
  "minDateFieldKey",
  "minDateOffsetDays",
  "repeatMaxItems",
  "allowMultipleFiles",
  "repeatItemLabel",
  "minSelectedOptions",
  "uploadFileNameTemplate",
  "nameCheckMode",
  "maxDateFieldKey",
  "choiceLayout",
  "infoStopsProgress",
  "defaultToday",
  "maxDateOffsetDays",
  "infoBareStyle",
  "max",
  "allowCustomOption",
  "optionsFromRepeatRoleKeys",
  "repeatTotalLabel",
  "alwaysDefaultToday",
  "maxDateOffsetDaysWhen",
  "repeatTotalFieldKey",
  "infoPaddingRightPx",
  "minLength",
  "optionsFromRepeatKindKey",
  "minDateOffsetDaysWhen",
  "maxDateOffsetMonths",
  "optionsFromRepeatFieldKey",
  "optionsFromRepeatFieldIdKey",
  "faqMainToggleEnabled",
  "repeatTotalSuffix",
  "faqMainDefaultExpanded",
  "infoPaddingLeftPx",
  "timezoneDefault",
  "repeatTotalTarget",
];

// The extra Oakcloud validation keys that are not in the live data.
const EXTRA_KEYS = [
  "equal",
  "minFormula",
  "maxFormula",
  "equalFormula",
  "startsWith",
  "containsText",
  "notContainsText",
  "endsWith",
  "pattern",
  "tooltipInfoPaddingTopPx",
  "tooltipInfoPaddingRightPx",
  "tooltipInfoPaddingBottomPx",
  "tooltipInfoPaddingLeftPx",
  "infoPaddingPx",
  "repeatCompactCards",
  "repeatSummaryFieldKeys",
];

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

// One record that uses every live key and every extra key with a valid value. infoBareStyle is on, so the background
// colour reads as null (Oakcloud gives a bare block no background); the other keys are set away from their defaults.
const FULL_RECORD = {
  maxLength: 40,
  infoInlineCard: true,
  tooltipEnabled: true,
  choiceInlineRight: true,
  infoShowInPdf: true,
  tooltipMode: "inline",
  infoBackgroundColor: "#ABC",
  tooltipInfoBackgroundColor: "#1F3A5F",
  layoutBreakBefore: true,
  min: 1,
  repeatMinItems: 2,
  repeatAddLabel: "Add person",
  maxDate: "2030-12-31",
  minDate: "today",
  maxFileSizeMb: 20,
  allowedMimeTypes: ["application/pdf"],
  faqDefaultState: "expanded",
  faqSearchEnabled: false,
  splitPhoneCountryCode: true,
  phoneDefaultCountryCode: "+60",
  defaultValue: "Hello",
  minDateFieldKey: "start_date",
  minDateOffsetDays: 3,
  repeatMaxItems: 9,
  allowMultipleFiles: true,
  repeatItemLabel: "Person",
  minSelectedOptions: 2,
  uploadFileNameTemplate: "{name}",
  nameCheckMode: "advisory",
  maxDateFieldKey: "end_date",
  choiceLayout: "chips",
  infoStopsProgress: true,
  defaultToday: true,
  maxDateOffsetDays: -2,
  infoBareStyle: true,
  max: 100,
  allowCustomOption: true,
  optionsFromRepeatRoleKeys: ["director"],
  repeatTotalLabel: "Sum",
  alwaysDefaultToday: true,
  maxDateOffsetDaysWhen: { fieldKey: "a", equals: "Yes", offsetDays: 5 },
  repeatTotalFieldKey: "share_total",
  infoPaddingRightPx: 6,
  minLength: 2,
  optionsFromRepeatKindKey: "kind",
  minDateOffsetDaysWhen: { fieldKey: "b", equals: "No", offsetDays: -5 },
  minDateOffsetMonths: -3,
  maxDateOffsetMonths: 2,
  optionsFromRepeatFieldKey: "people",
  optionsFromRepeatFieldIdKey: "people_ids",
  faqMainToggleEnabled: true,
  repeatTotalSuffix: "%",
  faqMainDefaultExpanded: true,
  infoPaddingLeftPx: 4,
  infoPaddingTopPx: 5,
  infoPaddingBottomPx: 7,
  timezoneDefault: "UTC",
  repeatTotalTarget: 100,
  equal: 5,
  minFormula: "a+1",
  maxFormula: "a+9",
  equalFormula: "a",
  startsWith: "A",
  containsText: "B",
  notContainsText: "C",
  endsWith: "D",
  pattern: "^[A-Z]+$",
  tooltipInfoPaddingTopPx: 4,
  tooltipInfoPaddingRightPx: 5,
  tooltipInfoPaddingBottomPx: 6,
  tooltipInfoPaddingLeftPx: 7,
  infoPaddingPx: 9,
  repeatCompactCards: true,
  repeatSummaryFieldKeys: ["name", "email"],
};

interface KeyCase {
  key: string;
  fallback: unknown;
  wrong: unknown;
  bad?: [unknown, unknown];
  good: [unknown, unknown];
}

// One row per key of the reader output: the default, a wrong type, an out-of-range value (where there is one) and a good value.
const KEY_CASES: KeyCase[] = [
  { key: "maxLength", fallback: null, wrong: "x", bad: [0, null], good: [40, 40] },
  { key: "infoInlineCard", fallback: false, wrong: "yes", good: [true, true] },
  { key: "tooltipEnabled", fallback: false, wrong: 1, good: [true, true] },
  { key: "choiceInlineRight", fallback: false, wrong: "true", good: [true, true] },
  { key: "infoShowInPdf", fallback: false, wrong: [], good: [true, true] },
  { key: "tooltipMode", fallback: "hover", wrong: 5, bad: ["popup", "hover"], good: ["inline", "inline"] },
  { key: "infoBackgroundColor", fallback: null, wrong: true, bad: ["red", null], good: ["#ABC", "#aabbcc"] },
  { key: "tooltipInfoBackgroundColor", fallback: null, wrong: 5, bad: ["#12345", null], good: ["#1F3A5F", "#1f3a5f"] },
  { key: "layoutBreakBefore", fallback: false, wrong: "true", good: [true, true] },
  { key: "min", fallback: null, wrong: "5", good: [-2, -2] },
  { key: "repeatMinItems", fallback: 1, wrong: "3", bad: [51, 50], good: [2.9, 2] },
  { key: "repeatAddLabel", fallback: "Add row", wrong: 5, bad: ["", "Add row"], good: [" Add ", "Add"] },
  { key: "maxDate", fallback: null, wrong: 20261220, bad: ["2026-02-30", null], good: ["today", "today"] },
  { key: "minDate", fallback: null, wrong: true, bad: ["2026-13-01", null], good: ["2026-12-20", "2026-12-20"] },
  { key: "maxFileSizeMb", fallback: null, wrong: "10", bad: [0, null], good: [100, 100] },
  { key: "allowedMimeTypes", fallback: [], wrong: "pdf", bad: [["m".repeat(121)], []], good: [["application/pdf"], ["application/pdf"]] },
  { key: "faqDefaultState", fallback: "collapsed", wrong: 5, bad: ["open", "collapsed"], good: ["expanded", "expanded"] },
  { key: "faqSearchEnabled", fallback: true, wrong: "false", good: [false, false] },
  { key: "splitPhoneCountryCode", fallback: false, wrong: "true", good: [true, true] },
  { key: "phoneDefaultCountryCode", fallback: "+65", wrong: 65, bad: ["+999", "+65"], good: ["+60", "+60"] },
  { key: "defaultValue", fallback: null, wrong: 5, bad: ["", null], good: ["Hello", "Hello"] },
  { key: "minDateFieldKey", fallback: null, wrong: 5, bad: ["", null], good: [" start_date ", "start_date"] },
  { key: "minDateOffsetDays", fallback: 0, wrong: "5", bad: [-3651, 0], good: [3, 3] },
  { key: "repeatMaxItems", fallback: null, wrong: "3", bad: [99, 50], good: [7, 7] },
  { key: "allowMultipleFiles", fallback: false, wrong: "true", good: [true, true] },
  { key: "repeatItemLabel", fallback: null, wrong: 5, bad: ["", null], good: [" Person ", "Person"] },
  { key: "minSelectedOptions", fallback: null, wrong: "2", bad: [0, null], good: [2, 2] },
  { key: "uploadFileNameTemplate", fallback: null, wrong: 5, bad: ["", null], good: [" {name} ", "{name}"] },
  { key: "nameCheckMode", fallback: "strict", wrong: 5, bad: ["lenient", "strict"], good: ["advisory", "advisory"] },
  { key: "maxDateFieldKey", fallback: null, wrong: 5, bad: ["", null], good: ["end_date", "end_date"] },
  { key: "choiceLayout", fallback: "list", wrong: 5, bad: ["grid", "list"], good: ["chips", "chips"] },
  { key: "infoStopsProgress", fallback: false, wrong: "true", good: [true, true] },
  { key: "defaultToday", fallback: false, wrong: "true", good: [true, true] },
  { key: "maxDateOffsetDays", fallback: 0, wrong: "5", bad: [3651, 0], good: [-2, -2] },
  { key: "infoBareStyle", fallback: false, wrong: "true", good: [true, true] },
  { key: "max", fallback: null, wrong: "5", good: [100, 100] },
  { key: "allowCustomOption", fallback: false, wrong: "true", good: [true, true] },
  { key: "optionsFromRepeatRoleKeys", fallback: [], wrong: "a", bad: [["a", "b", "c", "d"], ["a", "b", "c"]], good: [["director"], ["director"]] },
  { key: "repeatTotalLabel", fallback: "Total", wrong: 5, bad: ["", "Total"], good: [" Sum ", "Sum"] },
  { key: "alwaysDefaultToday", fallback: false, wrong: "true", good: [true, true] },
  { key: "maxDateOffsetDaysWhen", fallback: null, wrong: "x", bad: [{ fieldKey: "a", equals: "Yes", offsetDays: 3651 }, null], good: [{ fieldKey: "a", equals: "Yes", offsetDays: 5 }, { fieldKey: "a", equals: "Yes", offsetDays: 5 }] },
  { key: "repeatTotalFieldKey", fallback: null, wrong: 5, bad: ["", null], good: ["share_total", "share_total"] },
  { key: "infoPaddingRightPx", fallback: null, wrong: true, bad: [81, null], good: [6, 6] },
  { key: "minLength", fallback: null, wrong: "2", bad: [5001, null], good: [2, 2] },
  { key: "optionsFromRepeatKindKey", fallback: null, wrong: 5, bad: ["", null], good: ["kind", "kind"] },
  { key: "minDateOffsetDaysWhen", fallback: null, wrong: "x", bad: [{ fieldKey: "b", equals: "No", offsetDays: -3651 }, null], good: [{ fieldKey: "b", equals: "No", offsetDays: -5 }, { fieldKey: "b", equals: "No", offsetDays: -5 }] },
  { key: "minDateOffsetMonths", fallback: 0, wrong: "2", bad: [121, 0], good: [-3, -3] },
  { key: "maxDateOffsetMonths", fallback: 0, wrong: "2", bad: [121, 0], good: [2, 2] },
  { key: "optionsFromRepeatFieldKey", fallback: null, wrong: 5, bad: ["", null], good: ["people", "people"] },
  { key: "optionsFromRepeatFieldIdKey", fallback: null, wrong: 5, bad: ["", null], good: ["people_ids", "people_ids"] },
  { key: "faqMainToggleEnabled", fallback: false, wrong: "true", good: [true, true] },
  { key: "repeatTotalSuffix", fallback: "", wrong: 5, bad: ["%".repeat(11), "%".repeat(10)], good: [" % ", " % "] },
  { key: "faqMainDefaultExpanded", fallback: true, wrong: "yes", good: [true, true] },
  { key: "infoPaddingLeftPx", fallback: null, wrong: [], bad: [-1, null], good: ["12", 12] },
  { key: "infoPaddingTopPx", fallback: null, wrong: true, bad: [-1, null], good: [4, 4] },
  { key: "infoPaddingBottomPx", fallback: null, wrong: true, bad: [81, null], good: [6, 6] },
  { key: "timezoneDefault", fallback: "Asia/Singapore", wrong: 8, bad: ["Mars/Base", "Asia/Singapore"], good: ["UTC", "UTC"] },
  { key: "repeatTotalTarget", fallback: null, wrong: "100", bad: [0, null], good: [100, 100] },
  { key: "equal", fallback: null, wrong: "5", good: [7, 7] },
  { key: "minFormula", fallback: null, wrong: 5, bad: ["", null], good: ["a+1", "a+1"] },
  { key: "maxFormula", fallback: null, wrong: 5, bad: ["", null], good: ["a+9", "a+9"] },
  { key: "equalFormula", fallback: null, wrong: 5, bad: ["", null], good: ["a", "a"] },
  { key: "startsWith", fallback: null, wrong: 5, bad: ["", null], good: ["A", "A"] },
  { key: "containsText", fallback: null, wrong: 5, bad: ["", null], good: ["B", "B"] },
  { key: "notContainsText", fallback: null, wrong: 5, bad: ["", null], good: ["C", "C"] },
  { key: "endsWith", fallback: null, wrong: 5, bad: ["", null], good: ["D", "D"] },
  { key: "pattern", fallback: null, wrong: 5, bad: ["", null], good: ["^[A-Z]+$", "^[A-Z]+$"] },
  { key: "tooltipInfoPaddingTopPx", fallback: 8, wrong: true, bad: [81, 8], good: [4, 4] },
  { key: "tooltipInfoPaddingRightPx", fallback: 12, wrong: true, bad: [-1, 12], good: [5, 5] },
  { key: "tooltipInfoPaddingBottomPx", fallback: 8, wrong: true, bad: [81, 8], good: [6, 6] },
  { key: "tooltipInfoPaddingLeftPx", fallback: 12, wrong: true, bad: [-1, 12], good: [7, 7] },
  { key: "infoPaddingPx", fallback: null, wrong: true, bad: [-1, null], good: [9, 9] },
  { key: "repeatCompactCards", fallback: false, wrong: "true", good: [true, true] },
  {
    key: "repeatSummaryFieldKeys",
    fallback: [],
    wrong: "a",
    bad: [["a", "b", "c", "d", "e", "f", "g", "h", "i"], ["a", "b", "c", "d", "e", "f", "g", "h"]],
    good: [["name", "email"], ["name", "email"]],
  },
];

describe("readFieldValidation", () => {
  it("has a case for every live key", () => {
    const covered = KEY_CASES.map((item) => item.key);
    for (const key of LIVE_KEYS) expect(covered).toContain(key);
  });

  it("has a case for every extra key", () => {
    const covered = KEY_CASES.map((item) => item.key);
    for (const key of EXTRA_KEYS) expect(covered).toContain(key);
  });

  it("has a case for exactly the keys the reader returns", () => {
    const covered = KEY_CASES.map((item) => item.key).sort();
    expect(covered).toEqual(Object.keys(readFieldValidation({})).sort());
  });

  it.each(KEY_CASES)("gives the default for $key when the key is missing", ({ key, fallback }) => {
    expect(readFieldValidation({})[key as keyof ReturnType<typeof readFieldValidation>]).toEqual(fallback);
  });

  it.each(KEY_CASES)("gives the default for $key when the value is wrong", ({ key, fallback, wrong }) => {
    expect(readFieldValidation({ [key]: wrong })[key as keyof ReturnType<typeof readFieldValidation>]).toEqual(fallback);
  });

  it.each(KEY_CASES.filter((item) => item.bad))("clamps or drops $key when out of range", ({ key, bad }) => {
    const [raw, expected] = bad as [unknown, unknown];
    expect(readFieldValidation({ [key]: raw })[key as keyof ReturnType<typeof readFieldValidation>]).toEqual(expected);
  });

  it.each(KEY_CASES)("returns $key as read when the value is good", ({ key, good }) => {
    const [raw, expected] = good;
    expect(readFieldValidation({ [key]: raw })[key as keyof ReturnType<typeof readFieldValidation>]).toEqual(expected);
  });

  it("reads a record that uses all live and extra keys, with none dropped", () => {
    const result = readFieldValidation(deepFreeze({ ...FULL_RECORD }));
    expect(result).toMatchObject({
      maxLength: 40,
      infoInlineCard: true,
      tooltipEnabled: true,
      choiceInlineRight: true,
      infoShowInPdf: true,
      tooltipMode: "inline",
      infoBackgroundColor: null,
      tooltipInfoBackgroundColor: "#1f3a5f",
      layoutBreakBefore: true,
      min: 1,
      repeatMinItems: 2,
      repeatAddLabel: "Add person",
      maxDate: "2030-12-31",
      minDate: "today",
      maxFileSizeMb: 20,
      allowedMimeTypes: ["application/pdf"],
      faqDefaultState: "expanded",
      faqSearchEnabled: false,
      splitPhoneCountryCode: true,
      phoneDefaultCountryCode: "+60",
      defaultValue: "Hello",
      minDateFieldKey: "start_date",
      minDateOffsetDays: 3,
      repeatMaxItems: 9,
      allowMultipleFiles: true,
      repeatItemLabel: "Person",
      minSelectedOptions: 2,
      uploadFileNameTemplate: "{name}",
      nameCheckMode: "advisory",
      maxDateFieldKey: "end_date",
      choiceLayout: "chips",
      infoStopsProgress: true,
      defaultToday: true,
      maxDateOffsetDays: -2,
      infoBareStyle: true,
      max: 100,
      allowCustomOption: true,
      optionsFromRepeatRoleKeys: ["director"],
      repeatTotalLabel: "Sum",
      alwaysDefaultToday: true,
      maxDateOffsetDaysWhen: { fieldKey: "a", equals: "Yes", offsetDays: 5 },
      repeatTotalFieldKey: "share_total",
      infoPaddingRightPx: 6,
      minLength: 2,
      optionsFromRepeatKindKey: "kind",
      minDateOffsetDaysWhen: { fieldKey: "b", equals: "No", offsetDays: -5 },
      minDateOffsetMonths: -3,
      maxDateOffsetMonths: 2,
      optionsFromRepeatFieldKey: "people",
      optionsFromRepeatFieldIdKey: "people_ids",
      faqMainToggleEnabled: true,
      repeatTotalSuffix: "%",
      faqMainDefaultExpanded: true,
      infoPaddingLeftPx: 4,
      infoPaddingTopPx: 5,
      infoPaddingBottomPx: 7,
      timezoneDefault: "UTC",
      repeatTotalTarget: 100,
      equal: 5,
      minFormula: "a+1",
      maxFormula: "a+9",
      equalFormula: "a",
      startsWith: "A",
      containsText: "B",
      notContainsText: "C",
      endsWith: "D",
      pattern: "^[A-Z]+$",
      tooltipInfoPaddingTopPx: 4,
      tooltipInfoPaddingRightPx: 5,
      tooltipInfoPaddingBottomPx: 6,
      tooltipInfoPaddingLeftPx: 7,
      infoPaddingPx: 9,
      repeatCompactCards: true,
      repeatSummaryFieldKeys: ["name", "email"],
    });
  });

  it("pins the defaults", () => {
    expect(readFieldValidation({})).toMatchObject({
      faqSearchEnabled: true,
      maxFileSizeMb: null,
      repeatMinItems: 1,
      repeatAddLabel: "Add row",
      repeatTotalLabel: "Total",
      phoneDefaultCountryCode: "+65",
      timezoneDefault: "Asia/Singapore",
      tooltipMode: "hover",
      tooltipInfoPaddingTopPx: 8,
      tooltipInfoPaddingRightPx: 12,
      tooltipInfoPaddingBottomPx: 8,
      tooltipInfoPaddingLeftPx: 12,
      choiceLayout: "list",
      faqDefaultState: "collapsed",
      nameCheckMode: "strict",
      faqMainDefaultExpanded: true,
    });
  });

  it("pins the clamps of the repeat rules", () => {
    expect(readFieldValidation({ repeatMinItems: 0 }).repeatMinItems).toBe(1);
    expect(readFieldValidation({ repeatMinItems: -3 }).repeatMinItems).toBe(1);
    expect(readFieldValidation({ repeatMinItems: 51 }).repeatMinItems).toBe(50);
    expect(readFieldValidation({ repeatMinItems: 2.9 }).repeatMinItems).toBe(2);
    expect(readFieldValidation({ repeatMaxItems: 1, repeatMinItems: 3 }).repeatMaxItems).toBe(3);
    expect(readFieldValidation({ repeatMaxItems: 99 }).repeatMaxItems).toBe(50);
    expect(readFieldValidation({}).repeatMaxItems).toBeNull();
    expect(readFieldValidation({ repeatSummaryFieldKeys: ["a", "b", "c", "d", "e", "f", "g", "h", "i"] }).repeatSummaryFieldKeys)
      .toHaveLength(8);
  });

  it("pins the phone and time zone defaults", () => {
    expect(readFieldValidation({ phoneDefaultCountryCode: "+999" }).phoneDefaultCountryCode).toBe("+65");
    expect(readFieldValidation({ phoneDefaultCountryCode: "65" }).phoneDefaultCountryCode).toBe("+65");
    expect(readFieldValidation({ phoneDefaultCountryCode: "+65 " }).phoneDefaultCountryCode).toBe("+65");
    expect(readFieldValidation({ timezoneDefault: "Mars/Base" }).timezoneDefault).toBe("Asia/Singapore");
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives every default for %j", (raw) => {
    expect(readFieldValidation(raw)).toEqual(readFieldValidation({}));
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = {
      maxLength: "x",
      infoInlineCard: "yes",
      min: "5",
      repeatMinItems: true,
      maxDate: 20261220,
      allowedMimeTypes: "pdf",
      faqDefaultState: 7,
      repeatSummaryFieldKeys: [1, null, {}],
      timezoneDefault: [],
      tooltipInfoPaddingTopPx: [],
      infoPaddingLeftPx: {},
    };
    expect(readFieldValidation(deepFreeze(garbage))).toEqual(readFieldValidation({}));
  });

  it("returns a fresh object each time and leaves the input unchanged", () => {
    const input = deepFreeze({ allowedMimeTypes: ["application/pdf"], maxDateOffsetDaysWhen: { fieldKey: "a", equals: "Yes", offsetDays: 1 } });
    const first = readFieldValidation(input);
    const second = readFieldValidation(input);
    expect(first).not.toBe(second);
    expect(first.allowedMimeTypes).not.toBe(input.allowedMimeTypes);
    expect(input).toEqual({ allowedMimeTypes: ["application/pdf"], maxDateOffsetDaysWhen: { fieldKey: "a", equals: "Yes", offsetDays: 1 } });
  });
});
