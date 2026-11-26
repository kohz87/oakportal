import { describe, expect, it } from "vitest";
import { deriveResponseStatus } from "./derive-response-status";

describe("deriveResponseStatus", () => {
  it("prefers reviewed, then flagged, then sent to intake", () => {
    expect(deriveResponseStatus({ reviewed: true, flagged: true, sentToIntake: true })).toBe("Reviewed");
    expect(deriveResponseStatus({ reviewed: false, flagged: true, sentToIntake: true })).toBe("Flagged");
    expect(deriveResponseStatus({ reviewed: false, flagged: false, sentToIntake: true })).toBe("Sent to intake");
    expect(deriveResponseStatus({ reviewed: false, flagged: false, sentToIntake: false })).toBe("New");
  });
});
