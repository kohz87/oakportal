import { describe, expect, it } from "vitest";
import { readChoiceRules } from "@/lib/forms/validation/read-choice-rules";

type Reader = ReturnType<typeof readChoiceRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const ROWS: Row[] = [
  { key: "choiceInlineRight", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true], [false, false]] },
  { key: "choiceLayout", fallback: "list", wrong: [5, true, null, []], out: [["grid", "list"], ["CHIPS", "list"], [" chips", "list"]], good: [["chips", "chips"], ["list", "list"]] },
  { key: "minSelectedOptions", fallback: null, wrong: ["2", true, null, []], out: [[0, null], [-1, null], [1.5, null]], good: [[1, 1], [5, 5], [99, 99]] },
  { key: "allowCustomOption", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "optionsFromRepeatFieldKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["k".repeat(121), null]], good: [["  person_rows ", "person_rows"], ["k".repeat(120), "k".repeat(120)]] },
  { key: "optionsFromRepeatFieldIdKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["k".repeat(121), null]], good: [[" person_ids ", "person_ids"]] },
  { key: "optionsFromRepeatKindKey", fallback: null, wrong: [5, true, [], null], out: [["", null], ["k".repeat(121), null]], good: [[" person_kind ", "person_kind"]] },
  { key: "optionsFromRepeatRoleKeys", fallback: [], wrong: ["director", 5, null, {}], out: [[["a", "b", "c", "d"], ["a", "b", "c"]], [["k".repeat(121), "ok"], ["ok"]]], good: [[["director", "shareholder"], ["director", "shareholder"]], [["a", "b", "c"], ["a", "b", "c"]]] },
  { key: "nameCheckMode", fallback: "strict", wrong: [5, true, null, []], out: [["Advisory", "strict"], ["lenient", "strict"]], good: [["advisory", "advisory"], ["strict", "strict"]] },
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

describe("readChoiceRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readChoiceRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readChoiceRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readChoiceRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readChoiceRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readChoiceRules(deepFreeze(garbage))).toEqual(readChoiceRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ optionsFromRepeatRoleKeys: ["director"] });
    const result = readChoiceRules(input);
    expect(result.optionsFromRepeatRoleKeys).not.toBe(input.optionsFromRepeatRoleKeys);
    expect(input).toEqual({ optionsFromRepeatRoleKeys: ["director"] });
  });
});
