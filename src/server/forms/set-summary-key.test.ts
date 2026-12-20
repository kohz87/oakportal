import { describe, expect, it } from "vitest";
import { setSummaryKey } from "./set-summary-key";

describe("setSummaryKey", () => {
  it("adds a key to empty settings, creating the response table", () => {
    expect(setSummaryKey(null, "a", true)).toEqual({ responseTable: { summaryFieldKeys: ["a"] } });
  });

  it("removes an existing key", () => {
    expect(setSummaryKey({ responseTable: { summaryFieldKeys: ["a", "b"] } }, "a", false)).toEqual({
      responseTable: { summaryFieldKeys: ["b"] },
    });
  });

  it("returns null when adding a key already present", () => {
    expect(setSummaryKey({ responseTable: { summaryFieldKeys: ["a"] } }, "a", true)).toBeNull();
  });

  it("keeps the column order", () => {
    expect(setSummaryKey({ responseTable: { summaryFieldKeys: ["a"], columnOrder: ["b", "a"] } }, "c", true)).toEqual({
      responseTable: { summaryFieldKeys: ["a", "c"], columnOrder: ["b", "a"] },
    });
  });

  it("keeps unrelated settings", () => {
    expect(setSummaryKey({ acceptingResponses: false }, "a", true)).toEqual({
      acceptingResponses: false,
      responseTable: { summaryFieldKeys: ["a"] },
    });
  });
});

describe("setSummaryKey order", () => {
  it("adds the key at the end and keeps the stored order, as Oakcloud does", () => {
    const out = setSummaryKey({ responseTable: { summaryFieldKeys: ["c", "b"] } }, "a", true);
    expect(out).toEqual({ responseTable: { summaryFieldKeys: ["c", "b", "a"] } });
  });
});
