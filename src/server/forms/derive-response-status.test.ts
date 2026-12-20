import { describe, expect, it } from "vitest";
import { deriveResponseStatus } from "./derive-response-status";

describe("deriveResponseStatus", () => {
  it("prefers the review state, then flagged, then sent to intake", () => {
    expect(deriveResponseStatus({ review: "reviewed", flagged: true, sentToIntake: true })).toBe("Reviewed");
    expect(deriveResponseStatus({ review: "new", flagged: true, sentToIntake: true })).toBe("Flagged");
    expect(deriveResponseStatus({ review: "new", flagged: false, sentToIntake: true })).toBe("Sent to intake");
    expect(deriveResponseStatus({ review: "new", flagged: false, sentToIntake: false })).toBe("New");
  });

  it("shows Needs follow-up and Archived over flags and intake", () => {
    expect(deriveResponseStatus({ review: "needs_follow_up", flagged: true, sentToIntake: true })).toBe("Needs follow-up");
    expect(deriveResponseStatus({ review: "archived", flagged: true, sentToIntake: true })).toBe("Archived");
  });
});
