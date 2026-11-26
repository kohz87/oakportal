import { describe, expect, it } from "vitest";
import { taskStatusView } from "./task-status-view";

describe("taskStatusView", () => {
  it("labels the open and closed task statuses", () => {
    expect(taskStatusView("IN_PROGRESS")).toEqual({ label: "In progress", tone: "blue" });
    expect(taskStatusView("COMPLETED")).toEqual({ label: "Completed", tone: "green" });
  });

  it("falls back to the raw status for an unknown value", () => {
    expect(taskStatusView("ARCHIVED")).toEqual({ label: "ARCHIVED", tone: "grey" });
  });
});
