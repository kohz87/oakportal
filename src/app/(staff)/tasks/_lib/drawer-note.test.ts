import { describe, expect, it } from "vitest";
import { drawerNote } from "./drawer-note";

const BASE = { failureReason: null, stageName: "Collect financials", createdAt: new Date("2026-11-20T02:00:00Z"), updatedAt: new Date("2026-11-25T02:00:00Z") };

describe("drawerNote", () => {
  it("does not repeat the status the pill shows", () => {
    expect(drawerNote({ ...BASE, status: "WAITING_ON_CLIENT" })).toBe("At Collect financials, since 25 Nov 2026");
    expect(drawerNote({ ...BASE, status: "PAUSED", stageName: null })).toBe("Since 25 Nov 2026");
  });
  it("keeps the usual note for other states", () => {
    expect(drawerNote({ ...BASE, status: "IN_PROGRESS" })).toBe("Working on Collect financials");
    expect(drawerNote({ ...BASE, status: "FAILED", failureReason: "ACRA rejected the filing" })).toBe("ACRA rejected the filing");
  });
});
