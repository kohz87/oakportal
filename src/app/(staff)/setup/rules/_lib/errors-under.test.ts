import { describe, expect, it } from "vitest";
import { errorsUnder } from "./errors-under";
import { unmatchedErrorLines } from "./unmatched-error-lines";

const fieldErrors = {
  "definition.milestones.0.key": ["Key is required"],
  "definition.milestones.1.expression.day": ["Too big"],
  "definition.name": ["Name is required"],
};

describe("errorsUnder", () => {
  it("collects messages under a prefix", () => {
    expect(errorsUnder(fieldErrors, "definition.milestones.1.")).toEqual(["Too big"]);
  });
});

describe("unmatchedErrorLines", () => {
  it("lists messages that no prefix covers", () => {
    expect(unmatchedErrorLines(fieldErrors, ["definition.milestones.", "definition.parameters."])).toEqual(["Name is required"]);
  });
});
