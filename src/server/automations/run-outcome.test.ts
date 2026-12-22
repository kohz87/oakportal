import { describe, expect, it } from "vitest";
import { runOutcome } from "./run-outcome";
import { skipReasonOf } from "./skip-reason-of";

describe("runOutcome", () => {
  it("names each run status in plain words", () => {
    expect(runOutcome("SUCCEEDED", null).label).toBe("Done");
    expect(runOutcome("NEEDS_ATTENTION", null).label).toBe("Needs attention");
    expect(runOutcome("DISMISSED", null).label).toBe("Dismissed");
    expect(runOutcome("RUNNING", null).label).toBe("Running");
  });

  it("tells a skip for conditions from a skip caused by an automation", () => {
    expect(runOutcome("SKIPPED", "Conditions not met: Entity type did not match.").label).toBe("Skipped: conditions not met");
    expect(runOutcome("SKIPPED", "Caused by automation Onboarding.").label).toBe("Skipped: caused by an automation");
  });

  it("reads a skip reason only from a stored definition object", () => {
    expect(skipReasonOf({ skipReason: "Conditions not met: x." })).toBe("Conditions not met: x.");
    expect(skipReasonOf(null)).toBeNull();
    expect(skipReasonOf({})).toBeNull();
  });
});
