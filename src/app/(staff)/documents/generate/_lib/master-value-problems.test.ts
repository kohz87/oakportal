import { describe, expect, it } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { masterValueProblems } from "./master-value-problems";

describe("masterValueProblems", () => {
  const keys: FieldSpec[] = [
    { key: "custom.agm_time", label: "AGM time", type: "time", choices: [], source: "inferred" },
    { key: "custom.agm_venue", label: "AGM venue", type: "text", choices: [], source: "inferred" },
  ];
  it("flags a time that is not a time", () => {
    expect(masterValueProblems(keys, { "custom.agm_time": "abc" })).toEqual({ "custom.agm_time": "Enter a time like 14:30 or 2:30pm." });
  });
  it("accepts the usual ways of writing a time", () => {
    for (const time of ["14:00", "9:30", "2.05pm", "9am", "0930"]) expect(masterValueProblems(keys, { "custom.agm_time": time })).toEqual({});
  });
  it("leaves a blank value to the review step, and other keys unchecked", () => {
    expect(masterValueProblems(keys, { "custom.agm_time": "  ", "custom.agm_venue": "???" })).toEqual({});
  });
  it("refuses a value that does not suit a type the template sets, not one only guessed", () => {
    const set: FieldSpec[] = [{ key: "custom.fee", label: "Fee", type: "currency", choices: [], source: "set" }];
    expect(masterValueProblems(set, { "custom.fee": "waived" })).toEqual({ "custom.fee": "Enter a number." });
    expect(masterValueProblems([{ ...set[0]!, source: "inferred" }], { "custom.fee": "waived" })).toEqual({});
  });
});
