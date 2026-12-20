import { describe, expect, it } from "vitest";
import { readTextRules } from "@/lib/forms/validation/read-text-rules";

interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const ROWS: Row[] = [
  { key: "maxLength", fallback: null, wrong: ["5", true, null, [], {}], out: [[0, null], [5001, null]], good: [[1, 1], [5000, 5000], [12.7, 12]] },
  { key: "minLength", fallback: null, wrong: ["5", true, null, []], out: [[-1, null], [5001, null]], good: [[0, 0], [5000, 5000]] },
  { key: "min", fallback: null, wrong: ["5", true, null, []], out: [[Number.POSITIVE_INFINITY, null], [Number.NaN, null]], good: [[-3.5, -3.5], [0, 0], [1000000, 1000000]] },
  { key: "max", fallback: null, wrong: ["5", true, null, []], out: [[Number.NEGATIVE_INFINITY, null]], good: [[-3.5, -3.5], [0, 0], [1000000, 1000000]] },
  { key: "equal", fallback: null, wrong: ["5", true, null, []], out: [[Number.POSITIVE_INFINITY, null]], good: [[7, 7], [0, 0]] },
  { key: "minFormula", fallback: null, wrong: [5, true, [], null], out: [["", null], ["   ", null], ["f".repeat(501), null]], good: [[" a+b ", "a+b"], ["f".repeat(500), "f".repeat(500)]] },
  { key: "maxFormula", fallback: null, wrong: [5, true, [], null], out: [["", null], ["f".repeat(501), null]], good: [[" a*2 ", "a*2"]] },
  { key: "equalFormula", fallback: null, wrong: [5, true, [], null], out: [["", null], ["f".repeat(501), null]], good: [[" b-1 ", "b-1"]] },
  { key: "startsWith", fallback: null, wrong: [5, true, [], {}, null], out: [["", null], ["s".repeat(201), "s".repeat(200)]], good: [[" A ", " A "], ["Mr", "Mr"]] },
  { key: "containsText", fallback: null, wrong: [5, true, [], {}, null], out: [["", null], ["c".repeat(201), "c".repeat(200)]], good: [[" x ", " x "]] },
  { key: "notContainsText", fallback: null, wrong: [5, true, [], {}, null], out: [["", null], ["n".repeat(201), "n".repeat(200)]], good: [["bad", "bad"]] },
  { key: "endsWith", fallback: null, wrong: [5, true, [], {}, null], out: [["", null], ["e".repeat(201), "e".repeat(200)]], good: [[".pdf", ".pdf"]] },
  { key: "pattern", fallback: null, wrong: [5, true, [], {}, null], out: [["", null], ["p".repeat(501), null]], good: [["^[A-Z]+$", "^[A-Z]+$"], ["p".repeat(500), "p".repeat(500)]] },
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

describe("readTextRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readTextRules({})[key as keyof ReturnType<typeof readTextRules>]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readTextRules({ [key]: raw })[key as keyof ReturnType<typeof readTextRules>]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readTextRules({ [key]: raw })[key as keyof ReturnType<typeof readTextRules>]).toEqual(expected);
  });

  it.each(good)("returns %s as stored when the value is %j", (key, raw, expected) => {
    expect(readTextRules({ [key]: raw })[key as keyof ReturnType<typeof readTextRules>]).toEqual(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readTextRules(deepFreeze(garbage))).toEqual(readTextRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ maxLength: 10, startsWith: "A" });
    const result = readTextRules(input);
    expect(result).not.toBe(input);
    expect(input).toEqual({ maxLength: 10, startsWith: "A" });
  });
});
