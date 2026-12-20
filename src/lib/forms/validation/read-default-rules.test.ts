import { describe, expect, it } from "vitest";
import { readDefaultRules } from "@/lib/forms/validation/read-default-rules";
import { DEFAULT_PHONE_COUNTRY_CODE, PHONE_COUNTRY_CODE_VALUES } from "@/lib/forms/validation/phone-country-codes";
import { DEFAULT_TIMEZONE, TIMEZONE_VALUES } from "@/lib/forms/validation/timezone-values";

type Reader = ReturnType<typeof readDefaultRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const ROWS: Row[] = [
  { key: "defaultValue", fallback: null, wrong: [5, true, [], null], out: [["", null], ["d".repeat(5001), null]], good: [["  Hello ", "  Hello "], ["d".repeat(5000), "d".repeat(5000)]] },
  { key: "defaultToday", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "alwaysDefaultToday", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "splitPhoneCountryCode", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "phoneDefaultCountryCode", fallback: "+65", wrong: [65, true, [], null], out: [["+999", "+65"], ["65", "+65"], ["", "+65"]], good: [["+65 ", "+65"], ["+1", "+1"], ["+976", "+976"]] },
  { key: "timezoneDefault", fallback: "Asia/Singapore", wrong: [8, true, [], null], out: [["Mars/Base", "Asia/Singapore"], ["asia/singapore", "Asia/Singapore"]], good: [[" Europe/London ", "Europe/London"], ["UTC", "UTC"]] },
];

const missing = ROWS.map((row) => [row.key, row.fallback] as const);
const wrong = ROWS.flatMap((row) => row.wrong.map((raw) => [row.key, raw, row.fallback] as const));
const out = ROWS.flatMap((row) => row.out.map(([raw, expected]) => [row.key, raw, expected] as const));
const good = ROWS.flatMap((row) => row.good.map(([raw, expected]) => [row.key, raw, expected] as const));

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

describe("readDefaultRules", () => {
  it("holds Oakcloud's 101 phone codes and 15 time zones, with Singapore as the defaults", () => {
    expect(PHONE_COUNTRY_CODE_VALUES).toHaveLength(101);
    expect(TIMEZONE_VALUES).toHaveLength(15);
    expect(DEFAULT_PHONE_COUNTRY_CODE).toBe("+65");
    expect(DEFAULT_TIMEZONE).toBe("Asia/Singapore");
  });

  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readDefaultRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readDefaultRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readDefaultRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readDefaultRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readDefaultRules(deepFreeze(garbage))).toEqual(readDefaultRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ timezoneDefault: "UTC" });
    expect(readDefaultRules(input)).not.toBe(input);
    expect(input).toEqual({ timezoneDefault: "UTC" });
  });
});
