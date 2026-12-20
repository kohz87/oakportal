import { describe, expect, it } from "vitest";
import { readTooltipRules } from "@/lib/forms/validation/read-tooltip-rules";

type Reader = ReturnType<typeof readTooltipRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const PADDING_WRONG = [true, [], {}, null, "wide"];
const PADDING_OUT = (fallback: number): [unknown, unknown][] => [[-1, fallback], [81, fallback]];
const PADDING_GOOD: [unknown, unknown][] = [[0, 0], [80, 80], [12.6, 13], ["12", 12]];

const ROWS: Row[] = [
  { key: "tooltipEnabled", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true], [false, false]] },
  { key: "tooltipMode", fallback: "hover", wrong: [5, true, null, []], out: [["INLINE", "hover"], ["popup", "hover"]], good: [["inline", "inline"], ["hover", "hover"]] },
  { key: "tooltipInfoBackgroundColor", fallback: null, wrong: [5, true, [], {}], out: [["red", null], ["#12345", null], ["#abcd", null]], good: [[" #ABC ", "#aabbcc"], ["#1F3A5F", "#1f3a5f"]] },
  { key: "tooltipInfoPaddingTopPx", fallback: 8, wrong: PADDING_WRONG, out: PADDING_OUT(8), good: PADDING_GOOD },
  { key: "tooltipInfoPaddingRightPx", fallback: 12, wrong: PADDING_WRONG, out: PADDING_OUT(12), good: PADDING_GOOD },
  { key: "tooltipInfoPaddingBottomPx", fallback: 8, wrong: PADDING_WRONG, out: PADDING_OUT(8), good: PADDING_GOOD },
  { key: "tooltipInfoPaddingLeftPx", fallback: 12, wrong: PADDING_WRONG, out: PADDING_OUT(12), good: PADDING_GOOD },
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

describe("readTooltipRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readTooltipRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readTooltipRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readTooltipRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readTooltipRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it("gives the Oakcloud padding defaults 8, 12, 8 and 12", () => {
    expect(readTooltipRules({})).toMatchObject({
      tooltipInfoPaddingTopPx: 8,
      tooltipInfoPaddingRightPx: 12,
      tooltipInfoPaddingBottomPx: 8,
      tooltipInfoPaddingLeftPx: 12,
    });
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readTooltipRules(deepFreeze(garbage))).toEqual(readTooltipRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ tooltipMode: "inline" });
    expect(readTooltipRules(input)).not.toBe(input);
    expect(input).toEqual({ tooltipMode: "inline" });
  });
});
