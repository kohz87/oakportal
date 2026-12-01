import { describe, expect, it } from "vitest";
import { deadlineStatusView } from "./deadline-status-view";

describe("deadlineStatusView", () => {
  it("shows closed deadlines as filed or waived", () => {
    expect(deadlineStatusView("COMPLETED", null)).toMatchObject({ label: "Filed", tone: "green" });
    expect(deadlineStatusView("WAIVED", null)).toMatchObject({ label: "Waived", tone: "grey" });
  });

  it("shows open deadlines by timing", () => {
    expect(deadlineStatusView("OPEN", "OVERDUE").label).toBe("Overdue");
    expect(deadlineStatusView("OPEN", "DUE_TODAY").label).toBe("Due today");
    expect(deadlineStatusView("OPEN", "UPCOMING").label).toBe("Pending filing");
  });

  it("gives an overdue deadline with a date to check one status, not two", () => {
    expect(deadlineStatusView("OPEN", "OVERDUE", true)).toEqual({ kind: "overdue", label: "Overdue · date to check", tone: "red" });
  });

  it("calls an open deadline that is not late yet but needs its date checked To be confirmed", () => {
    expect(deadlineStatusView("OPEN", "UPCOMING", true).label).toBe("To be confirmed");
    expect(deadlineStatusView("OPEN", "DUE_TODAY", true).label).toBe("To be confirmed");
  });

  it("ignores the date check on a closed deadline", () => {
    expect(deadlineStatusView("COMPLETED", null, true).label).toBe("Filed");
  });
});
