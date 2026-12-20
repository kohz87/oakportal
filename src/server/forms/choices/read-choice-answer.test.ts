import { describe, expect, it } from "vitest";
import { readChoiceAnswer } from "./read-choice-answer";

describe("readChoiceAnswer", () => {
  it("reads a plain string", () => {
    expect(readChoiceAnswer("Alpha")).toEqual([{ value: "Alpha", detailText: "", children: [] }]);
  });

  it("trims and drops a blank string", () => {
    expect(readChoiceAnswer("  Beta  ")).toEqual([{ value: "Beta", detailText: "", children: [] }]);
    expect(readChoiceAnswer("   ")).toEqual([]);
  });

  it("reads an object with detail text", () => {
    expect(readChoiceAnswer({ value: "Other", detailText: "Made up note" })).toEqual([
      { value: "Other", detailText: "Made up note", children: [] },
    ]);
  });

  it("reads nested children", () => {
    expect(readChoiceAnswer({ value: "Parent", children: ["Child one", { value: "Child two", detailText: "x" }] })).toEqual([
      {
        value: "Parent",
        detailText: "",
        children: [
          { value: "Child one", detailText: "", children: [] },
          { value: "Child two", detailText: "x", children: [] },
        ],
      },
    ]);
  });

  it("reads a list of mixed strings and objects", () => {
    expect(readChoiceAnswer(["One", { value: "Two", detailText: "d" }, "  ", null])).toEqual([
      { value: "One", detailText: "", children: [] },
      { value: "Two", detailText: "d", children: [] },
    ]);
  });

  it("ignores a number, null, a nested list and an object without a value", () => {
    expect(readChoiceAnswer(42)).toEqual([]);
    expect(readChoiceAnswer(null)).toEqual([]);
    expect(readChoiceAnswer([["inner"]])).toEqual([]);
    expect(readChoiceAnswer({ detailText: "no value" })).toEqual([]);
  });

  it("reads nesting as deep as it was stored, the way Oakcloud does", () => {
    const deep = { value: "A", children: [{ value: "B", children: [{ value: "C", detailText: "kept" }] }] };
    const [entry] = readChoiceAnswer(deep);
    expect(entry?.children[0]?.children[0]).toEqual({ value: "C", detailText: "kept", children: [] });
  });

  it("does not change its input", () => {
    const input = [{ value: " A ", detailText: "x", children: ["B"] }];
    const copy = JSON.parse(JSON.stringify(input));
    readChoiceAnswer(input);
    expect(input).toEqual(copy);
  });
});
