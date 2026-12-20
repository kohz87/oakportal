import { describe, expect, it } from "vitest";
import { readUploadRules } from "@/lib/forms/validation/read-upload-rules";

type Reader = ReturnType<typeof readUploadRules>;
interface Row {
  key: string;
  fallback: unknown;
  wrong: unknown[];
  out: [unknown, unknown][];
  good: [unknown, unknown][];
}

const MANY_TYPES = Array.from({ length: 21 }, (_, index) => `type/${index}`);

const ROWS: Row[] = [
  { key: "maxFileSizeMb", fallback: null, wrong: ["10", true, null, []], out: [[0, null], [101, null]], good: [[1, 1], [100, 100], [2.7, 2]] },
  { key: "allowMultipleFiles", fallback: false, wrong: ["true", 1, null, []], out: [], good: [[true, true], [false, false]] },
  {
    key: "allowedMimeTypes",
    fallback: [],
    wrong: ["application/pdf", 5, null, {}],
    out: [[["", "application/pdf"], ["application/pdf"]], [["m".repeat(121)], []], [MANY_TYPES, MANY_TYPES.slice(0, 20)]],
    good: [[["application/pdf", "image/png"], ["application/pdf", "image/png"]], [MANY_TYPES.slice(0, 20), MANY_TYPES.slice(0, 20)]],
  },
  { key: "uploadFileNameTemplate", fallback: null, wrong: [5, true, [], null], out: [["", null], ["   ", null], ["t".repeat(241), "t".repeat(240)]], good: [[" {name}-{date} ", "{name}-{date}"], ["t".repeat(240), "t".repeat(240)]] },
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

describe("readUploadRules", () => {
  it.each(missing)("gives the default for %s when the key is missing", (key, fallback) => {
    expect(readUploadRules({})[key as keyof Reader]).toEqual(fallback);
  });

  it.each(wrong)("gives the default for %s when the value is %j", (key, raw, fallback) => {
    expect(readUploadRules({ [key]: raw })[key as keyof Reader]).toEqual(fallback);
  });

  it.each(out)("clamps or drops %s when the value is %j", (key, raw, expected) => {
    expect(readUploadRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it.each(good)("returns %s as stored when the value is %j", (key, raw, expected) => {
    expect(readUploadRules({ [key]: raw })[key as keyof Reader]).toEqual(expected);
  });

  it("gives every default for a record full of wrong values", () => {
    const garbage = Object.fromEntries(ROWS.map((row) => [row.key, row.wrong[0]]));
    expect(readUploadRules(deepFreeze(garbage))).toEqual(readUploadRules({}));
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = deepFreeze({ allowedMimeTypes: ["application/pdf"] });
    const result = readUploadRules(input);
    expect(result.allowedMimeTypes).not.toBe(input.allowedMimeTypes);
    expect(input).toEqual({ allowedMimeTypes: ["application/pdf"] });
  });
});
