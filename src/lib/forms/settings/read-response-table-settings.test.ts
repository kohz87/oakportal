import { describe, expect, it } from "vitest";
import { readResponseTableSettings } from "@/lib/forms/settings/read-response-table-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = { summaryFieldKeys: [], columnOrder: [], columnWidths: {} };

describe("readResponseTableSettings", () => {
  it("gives empty settings when the section is missing", () => {
    expect(readResponseTableSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["summaryFieldKeys", "q1"],
    ["summaryFieldKeys", 3],
    ["summaryFieldKeys", null],
    ["columnOrder", "q1"],
    ["columnOrder", { 0: "q1" }],
    ["columnOrder", null],
  ])("gives an empty list for %s when the value is %j", (key, value) => {
    expect(readResponseTableSettings({ responseTable: { [key]: value } })).toEqual(DEFAULTS);
  });

  it.each([
    ["a list with spaces", [" q1 ", "q2"], ["q1", "q2"]],
    ["repeats", ["q1", "q2", "q1"], ["q1", "q2"]],
    ["blank and non-text items", ["", "  ", 5, "q3", null], ["q3"]],
  ])("reads summaryFieldKeys and columnOrder for %s", (_label, stored, expected) => {
    const read = readResponseTableSettings({ responseTable: { summaryFieldKeys: stored, columnOrder: stored } });
    expect(read.summaryFieldKeys).toEqual(expected);
    expect(read.columnOrder).toEqual(expected);
  });

  it.each([
    ["a numeric text", "300"],
    ["a boolean", true],
    ["null", null],
    ["a list", [300]],
  ])("drops the width of q1 when it is %s", (_label, value) => {
    expect(readResponseTableSettings({ responseTable: { columnWidths: { q1: value } } }).columnWidths).toEqual({});
  });

  it.each([
    ["the minimum less one, 119", 119, 120],
    ["the minimum, 120", 120, 120],
    ["the value 50, below the minimum", 50, 120],
    ["the maximum, 900", 900, 900],
    ["one above the maximum, 901", 901, 900],
    ["the value 5000, far above the maximum", 5000, 900],
    ["a fraction, 300.4", 300.4, 300],
    ["a fraction, 300.6", 300.6, 301],
  ])("width for %s", (_label, value, expected) => {
    expect(readResponseTableSettings({ responseTable: { columnWidths: { q1: value } } }).columnWidths).toEqual({
      q1: expected,
    });
  });

  it("keeps a good width as stored", () => {
    const read = readResponseTableSettings({ responseTable: { columnWidths: { q1: 240, q2: 480 } } });
    expect(read.columnWidths).toEqual({ q1: 240, q2: 480 });
  });

  it("never lets a __proto__ key into the widths", () => {
    const read = readResponseTableSettings(JSON.parse('{"responseTable":{"columnWidths":{"__proto__":300,"q1":200}}}'));
    expect(Object.getPrototypeOf(read.columnWidths)).toBe(Object.prototype);
    expect(read.columnWidths).toEqual({ q1: 200 });
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readResponseTableSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a section full of garbage", () => {
    const garbage = deepFreeze({ responseTable: { summaryFieldKeys: 1, columnOrder: {}, columnWidths: [120] } });
    expect(readResponseTableSettings(garbage)).toEqual(DEFAULTS);
  });
});
