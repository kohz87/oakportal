import { describe, expect, it } from "vitest";
import { knownAnswerOf } from "./known-answer-of";

describe("knownAnswerOf", () => {
  it("passes plain answers and unwraps a choice with Other text", () => {
    expect(knownAnswerOf("yes")).toBe("yes");
    expect(knownAnswerOf(3)).toBe(3);
    expect(knownAnswerOf({ value: "other", detailText: "x", children: [] })).toBe("other");
  });
  it("keeps a list's places: picks as values, an ID object or cleared marker as blank", () => {
    expect(knownAnswerOf([{ value: "a" }, "b", { masked: "S****1A", encrypted: "x" }, { cleared: true }])).toEqual(["a", "b", "", ""]);
    expect(knownAnswerOf([["a", { value: "b" }], []])).toEqual([["a", "b"], []]);
  });
  it("gives nothing for what a rule cannot read", () => {
    expect(knownAnswerOf({ masked: "S****1A", encrypted: "x" })).toBeNull();
    expect(knownAnswerOf({ time: "10:00", timezone: "Asia/Singapore" })).toBeNull();
    expect(knownAnswerOf(undefined)).toBeNull();
  });
});
