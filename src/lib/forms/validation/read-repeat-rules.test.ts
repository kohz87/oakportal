import { describe, expect, it } from "vitest";
import { readRepeatRules } from "@/lib/forms/validation/read-repeat-rules";

type Reader = ReturnType<typeof readRepeatRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const ROWS: Row[] = [
  { key: "repeatMinItems", fallback: 1, wrong: ["3", true, null, []], out: [[0, 1], [-3, 1], [51, 50]], good: [[1, 1], [2.9, 2], [50, 50]] },
  { key: "repeatAddLabel", fallback: "Add row", wrong: [5, true, [], null], out: [["", "Add row"], ["   ", "Add row"], ["a".repeat(81), "a".repeat(80)]], good: [[" Add person ", "Add person"], ["a".repeat(80), "a".repeat(80)]] },
  { key: "repeatItemLabel", fallback: null, wrong: [5, true, [], null], out: [["", null], ["i".repeat(81), "i".repeat(80)]], good: [[" Person ", "Person"], ["i".repeat(80), "i".repeat(80)]] },
  { key: "repeatTotalFieldKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["k".repeat(121), null]], good: [[" share_total ", "share_total"], ["k".repeat(120), "k".repeat(120)]] },
  { key: "repeatTotalLabel", fallback: "Total", wrong: [5, true, [], null], out: [["", "Total"], ["   ", "Total"], ["t".repeat(81), "t".repeat(80)]], good: [[" Sum ", "Sum"], ["t".repeat(80), "t".repeat(80)]] },
  { key: "repeatTotalSuffix", fallback: "", wrong: [5, true, [], null], out: [["%".repeat(11), "%".repeat(10)]], good: [[" % ", " % "], ["%", "%"], ["", ""]] },
  { key: "repeatTotalTarget", fallback: null, wrong: ["100", true, [], null], out: [[0, null], [-1, null], [Number.POSITIVE_INFINITY, null]], good: [[0.5, 0.5], [100, 100]] },
  { key: "repeatCompactCards", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  {
    key: "repeatSummaryFieldKeys",
    fallback: [],
    wrong: ["a", 5, null, {}],
    out: [[["a", "b", "c", "d", "e", "f", "g", "h", "i"], ["a", "b", "c", "d", "e", "f", "g", "h"]], [["k".repeat(121), "ok"], ["ok"]]],
    good: [[["a", "b"], ["a", "b"]], [["a", "b", "c", "d", "e", "f", "g", "h"], ["a", "b", "c", "d", "e", "f", "g", "h"]]],
  },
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

describe("readRepeatRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readRepeatRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readRepeatRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readRepeatRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readRepeatRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each([
    ["missing", {}, null],
    ["a string", { repeatMaxItems: "3" }, null],
    ["a boolean", { repeatMaxItems: true }, null],
    ["0 with the minimum at 1", { repeatMaxItems: 0 }, 1],
    ["1 with the minimum at 3 (clamped up to the minimum)", { repeatMinItems: 3, repeatMaxItems: 1 }, 3],
    ["3.9 with the minimum at 2", { repeatMinItems: 2, repeatMaxItems: 3.9 }, 3],
    ["99 (clamped to 50)", { repeatMaxItems: 99 }, 50],
    ["7 (kept)", { repeatMaxItems: 7 }, 7],
  ])("gives the maximum rows for %s", (_label, record, expected) => {
    expect(readRepeatRules(record).repeatMaxItems).toBe(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readRepeatRules(deepFreeze(garbage))).toEqual(readRepeatRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ repeatSummaryFieldKeys: ["a"] });
    const result = readRepeatRules(input);
    expect(result.repeatSummaryFieldKeys).not.toBe(input.repeatSummaryFieldKeys);
    expect(input).toEqual({ repeatSummaryFieldKeys: ["a"] });
  });
});
