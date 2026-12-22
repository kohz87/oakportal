import { describe, expect, it } from "vitest";
import { runStatusFromSteps } from "./run-status-from-steps";

describe("runStatusFromSteps", () => {
  it.each([
    [["SUCCEEDED", "SUCCEEDED"], "SUCCEEDED"],
    [["SUCCEEDED", "PENDING"], "RUNNING"],
    [["NEEDS_ATTENTION", "PENDING"], "NEEDS_ATTENTION"],
    [["SUCCEEDED", "DISMISSED"], "DISMISSED"],
    [["DISMISSED", "NEEDS_ATTENTION"], "DISMISSED"],
    [[], "RUNNING"],
  ])("%j makes the run %s", (steps, outcome) => {
    expect(runStatusFromSteps(steps)).toBe(outcome);
  });
});
