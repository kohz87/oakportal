import { describe, expect, it } from "vitest";
import { readDateRules } from "@/lib/forms/validation/read-date-rules";

type Reader = ReturnType<typeof readDateRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const OFFSET_WHEN = { fieldKey: "start_date", equals: "Yes", offsetDays: 7 };

const ROWS: Row[] = [
  { key: "minDate", fallback: null, wrong: [20261220, true, [], null], out: [["2026-02-30", null], ["2026-13-01", null], ["2026-1-01", null], ["not a date", null], ["", null]], good: [["2026-12-20", "2026-12-20"], [" TODAY ", "today"], ["today", "today"], ["2026-02-28", "2026-02-28"], ["2028-02-29", "2028-02-29"]] },
  { key: "maxDate", fallback: null, wrong: [20261220, true, [], null], out: [["2026-02-30", null], ["2026-04-31", null], ["2026-1-01", null], ["soon", null]], good: [["2030-06-30", "2030-06-30"], ["Today", "today"]] },
  { key: "minDateFieldKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["   ", null], ["k".repeat(121), null]], good: [["  start_date ", "start_date"], ["k".repeat(120), "k".repeat(120)]] },
  { key: "maxDateFieldKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["k".repeat(121), null]], good: [[" end_date ", "end_date"]] },
  { key: "minDateOffsetDays", fallback: 0, wrong: ["5", true, null, []], out: [[-3651, 0], [3651, 0]], good: [[-3650, -3650], [3650, 3650], [2.9, 2]] },
  { key: "maxDateOffsetDays", fallback: 0, wrong: ["5", true, null, []], out: [[-3651, 0], [3651, 0]], good: [[-3650, -3650], [3650, 3650], [-2.9, -2]] },
  { key: "minDateOffsetMonths", fallback: 0, wrong: ["5", true, null, []], out: [[-121, 0], [121, 0], [2.5, 2]], good: [[-120, -120], [120, 120], [3, 3]] },
  { key: "maxDateOffsetMonths", fallback: 0, wrong: ["5", true, null, []], out: [[-121, 0], [121, 0], [1.5, 1]], good: [[-120, -120], [120, 120], [1, 1]] },
  { key: "minDateOffsetDaysWhen", fallback: null, wrong: ["x", 5, true, [OFFSET_WHEN], {}], out: [[{ ...OFFSET_WHEN, offsetDays: 3651 }, null], [{ ...OFFSET_WHEN, fieldKey: "" }, null], [{ ...OFFSET_WHEN, equals: "" }, null]], good: [[{ ...OFFSET_WHEN, fieldKey: " start_date ", offsetDays: 7.9 }, OFFSET_WHEN]] },
  { key: "maxDateOffsetDaysWhen", fallback: null, wrong: ["x", 5, true, [OFFSET_WHEN], {}], out: [[{ ...OFFSET_WHEN, offsetDays: -3651 }, null], [{ ...OFFSET_WHEN, offsetDays: "7" }, null]], good: [[OFFSET_WHEN, OFFSET_WHEN]] },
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

describe("readDateRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readDateRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readDateRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readDateRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readDateRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readDateRules(deepFreeze(garbage))).toEqual(readDateRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ minDateOffsetDaysWhen: OFFSET_WHEN });
    const result = readDateRules(input);
    expect(result).not.toBe(input);
    expect(result.minDateOffsetDaysWhen).not.toBe(input.minDateOffsetDaysWhen);
    expect(input).toEqual({ minDateOffsetDaysWhen: OFFSET_WHEN });
  });
});
