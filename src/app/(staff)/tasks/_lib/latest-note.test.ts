import { describe, expect, it } from "vitest";
import { latestNote } from "./latest-note";

const BASE = { failureReason: null, stageName: "Company profile", createdAt: new Date("2026-11-20T02:00:00Z"), updatedAt: new Date("2026-11-25T02:00:00Z") };

describe("latestNote", () => {
  it("says why a failed task failed", () => {
    expect(latestNote({ ...BASE, status: "FAILED", failureReason: "ACRA rejected the filing" })).toBe("ACRA rejected the filing");
  });

  it("describes waiting, working and new tasks", () => {
    expect(latestNote({ ...BASE, status: "WAITING_ON_CLIENT" })).toBe("Waiting on the client");
    expect(latestNote({ ...BASE, status: "IN_PROGRESS" })).toBe("Working on Company profile");
    expect(latestNote({ ...BASE, status: "NOT_STARTED" })).toBe("Created 20 Nov 2026");
  });
});
