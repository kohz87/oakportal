import { describe, expect, it } from "vitest";
import { readInfoRules } from "@/lib/forms/validation/read-info-rules";

type Reader = ReturnType<typeof readInfoRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const PADDING_WRONG = [true, [], {}, null, "wide"];
const PADDING_OUT: [unknown, unknown][] = [[-1, null], [81, null]];
const PADDING_GOOD: [unknown, unknown][] = [[0, 0], [80, 80], [12.6, 13], ["12", 12]];

const ROWS: Row[] = [
  { key: "layoutBreakBefore", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "infoInlineCard", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "infoBareStyle", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "infoStopsProgress", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "infoShowInPdf", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
  { key: "infoBackgroundColor", fallback: null, wrong: [5, true, [], {}], out: [["red", null], ["#12345", null]], good: [["#ABC", "#aabbcc"], [" #1F3A5F ", "#1f3a5f"]] },
  { key: "infoPaddingPx", fallback: null, wrong: PADDING_WRONG, out: PADDING_OUT, good: PADDING_GOOD },
  { key: "infoPaddingTopPx", fallback: null, wrong: PADDING_WRONG, out: PADDING_OUT, good: PADDING_GOOD },
  { key: "infoPaddingRightPx", fallback: null, wrong: PADDING_WRONG, out: PADDING_OUT, good: PADDING_GOOD },
  { key: "infoPaddingBottomPx", fallback: null, wrong: PADDING_WRONG, out: PADDING_OUT, good: PADDING_GOOD },
  { key: "infoPaddingLeftPx", fallback: null, wrong: PADDING_WRONG, out: PADDING_OUT, good: PADDING_GOOD },
  { key: "faqDefaultState", fallback: "collapsed", wrong: [5, true, null, []], out: [["open", "collapsed"], ["Expanded", "collapsed"]], good: [["expanded", "expanded"], ["first_expanded", "first_expanded"], ["collapsed", "collapsed"]] },
  { key: "faqSearchEnabled", fallback: true, wrong: ["false", 0, null, []], out: [], good: [[false, false], [true, true]] },
  { key: "faqMainToggleEnabled", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true]] },
];

const missing = ROWS.map((row) => [row.key, row.fallback] as const);
const wrong = ROWS.flatMap((row) => row.wrong.map((raw) => [row.key, raw, row.fallback] as const));
const out = ROWS.flatMap((row) => row.out.map(([raw, expected]) => [row.key, raw, expected] as const));
const good = ROWS.flatMap((row) => row.good.map(([raw, expected]) => [row.key, raw, expected] as const));

// faqMainDefaultExpanded is the effective value: true when the main toggle is off, else the stored true.
const MAIN_EXPANDED = [
  ["the toggle is off and nothing is stored", {}, true],
  ["the toggle is off and the stored value is false", { faqMainToggleEnabled: false, faqMainDefaultExpanded: false }, true],
  ["the toggle is on and nothing is stored", { faqMainToggleEnabled: true }, false],
  ["the toggle is on and the stored value is a string", { faqMainToggleEnabled: true, faqMainDefaultExpanded: "yes" }, false],
  ["the toggle is on and the stored value is true", { faqMainToggleEnabled: true, faqMainDefaultExpanded: true }, true],
  ["the toggle is on and the stored value is false", { faqMainToggleEnabled: true, faqMainDefaultExpanded: false }, false],
] as const;

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

describe("readInfoRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readInfoRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readInfoRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readInfoRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as read when the value is %j", (key, raw, expected) => {
    expect(readInfoRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(MAIN_EXPANDED)("gives faqMainDefaultExpanded for a case where %s", (_label, record, expected) => {
    expect(readInfoRules(deepFreeze({ ...record })).faqMainDefaultExpanded).toBe(expected);
  });

  it("resolves each padding side to infoPaddingPx when the side is missing", () => {
    const result = readInfoRules({ infoPaddingPx: 10, infoPaddingLeftPx: 4 });
    expect(result).toMatchObject({
      infoPaddingPx: 10,
      infoPaddingTopPx: 10,
      infoPaddingRightPx: 10,
      infoPaddingBottomPx: 10,
      infoPaddingLeftPx: 4,
    });
  });

  it("gives zero on every side when the block is bare and has no padding", () => {
    expect(readInfoRules({ infoBareStyle: true })).toMatchObject({
      infoPaddingTopPx: 0,
      infoPaddingRightPx: 0,
      infoPaddingBottomPx: 0,
      infoPaddingLeftPx: 0,
    });
  });

  it("keeps null padding on every side when the block is not bare and has no padding", () => {
    expect(readInfoRules({})).toMatchObject({ infoPaddingTopPx: null, infoPaddingLeftPx: null, infoPaddingPx: null });
  });

  it("gives no background colour to a bare block", () => {
    expect(readInfoRules({ infoBareStyle: true, infoBackgroundColor: "#ABC" }).infoBackgroundColor).toBeNull();
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readInfoRules(deepFreeze(garbage))).toEqual(readInfoRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ infoPaddingPx: 6 });
    expect(readInfoRules(input)).not.toBe(input);
    expect(input).toEqual({ infoPaddingPx: 6 });
  });
});
