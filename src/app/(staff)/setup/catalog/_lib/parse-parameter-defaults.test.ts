import { describe, expect, it } from "vitest";
import { parseParameterDefaults } from "./parse-parameter-defaults";

const parameters = [
  { key: "due-day", type: "INTEGER" },
  { key: "reminder", type: "BOOLEAN" },
  { key: "note", type: "STRING" },
];

describe("parseParameterDefaults", () => {
  it("types the values that were filled in", () => {
    expect(parseParameterDefaults(parameters, { "due-day": "30", reminder: "true", note: "Check" })).toEqual({
      "due-day": 30,
      reminder: true,
      note: "Check",
    });
  });
  it("leaves out blank fields", () => {
    expect(parseParameterDefaults(parameters, { "due-day": "  ", note: "" })).toEqual({});
  });
  it("ignores fields that are not parameters", () => {
    expect(parseParameterDefaults(parameters, { other: "x" })).toEqual({});
  });
});
