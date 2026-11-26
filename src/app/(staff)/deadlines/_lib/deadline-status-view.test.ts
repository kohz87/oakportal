import { describe, expect, it } from "vitest";
import { deadlineStatusView } from "./deadline-status-view";

describe("deadlineStatusView", () => {
  it("shows closed deadlines as filed or waived", () => {
    expect(deadlineStatusView("COMPLETED", null)).toEqual({ label: "Filed", tone: "green" });
    expect(deadlineStatusView("WAIVED", null)).toEqual({ label: "Waived", tone: "grey" });
  });

  it("shows open deadlines by timing", () => {
    expect(deadlineStatusView("OPEN", "OVERDUE").label).toBe("Overdue");
    expect(deadlineStatusView("OPEN", "DUE_TODAY").label).toBe("Due today");
    expect(deadlineStatusView("OPEN", "UPCOMING").label).toBe("Pending filing");
  });
});
