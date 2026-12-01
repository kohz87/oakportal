import { describe, expect, it } from "vitest";
import { masterValueProblems } from "./master-value-problems";

describe("masterValueProblems", () => {
  const keys = ["custom.agm_time", "custom.agm_venue"];
  it("flags a time that is not a time", () => {
    expect(masterValueProblems(keys, { "custom.agm_time": "abc" })).toEqual({ "custom.agm_time": "Enter a time like 14:00 or 2:30pm." });
  });
  it("accepts the usual ways of writing a time", () => {
    for (const time of ["14:00", "9:30", "2.05pm", "9am", "0930"]) expect(masterValueProblems(keys, { "custom.agm_time": time })).toEqual({});
  });
  it("leaves a blank value to the review step, and other keys unchecked", () => {
    expect(masterValueProblems(keys, { "custom.agm_time": "  ", "custom.agm_venue": "???" })).toEqual({});
  });
});
