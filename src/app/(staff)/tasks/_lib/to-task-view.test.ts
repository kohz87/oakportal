import { describe, expect, it } from "vitest";
import { toTaskView, type TaskListRow } from "./to-task-view";

function listRow(overrides: Partial<TaskListRow>): TaskListRow {
  return {
    id: "t1",
    title: "Corporate tax return",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    dueDate: new Date("2026-12-01T00:00:00Z"),
    createdAt: new Date("2026-11-20T00:00:00Z"),
    updatedAt: new Date("2026-11-20T00:00:00Z"),
    company: { id: "c1", name: "Harbourline Logistics" },
    owner: null,
    pipeline: { id: "p1", name: "Client Onboarding", versionId: "v1", version: 1 },
    currentStage: { id: "s1", name: "Company profile", position: 1, status: "IN_PROGRESS", actionType: "COMPANY_PROFILE" },
    stageCount: 4,
    ...overrides,
  } as TaskListRow;
}

describe("toTaskView", () => {
  it("shows the current stage, owner and due date", () => {
    const view = toTaskView(listRow({}));
    expect(view.stageLabel).toBe("Company profile");
    expect(view.stagePosition).toBe(1);
    expect(view.ownerName).toBe("Unassigned");
    expect(view.dueLabel).toBe("1 Dec 2026");
    expect(view.latest).toBe("Working on Company profile");
    expect(view.statusLabel).toBe("In progress");
  });

  it("says Done for a completed task with no current stage", () => {
    const view = toTaskView(listRow({ status: "COMPLETED", currentStage: null }));
    expect(view.stageLabel).toBe("Done");
    expect(view.stageName).toBeNull();
  });

  it("says No date when there is no due date", () => {
    expect(toTaskView(listRow({ dueDate: null })).dueLabel).toBe("No date");
  });

  it("says Done for a completed task that still has its last stage", () => {
    expect(toTaskView(listRow({ status: "COMPLETED" })).stageLabel).toBe("Done");
  });

  it("flags only open work that was due before today", () => {
    const now = new Date("2026-12-12T04:00:00Z");
    const overdue = (overrides: Partial<TaskListRow>) => toTaskView(listRow({ dueDate: new Date("2026-12-11T00:00:00Z"), ...overrides }), now).overdue;
    expect(overdue({})).toBe(true);
    expect(overdue({ status: "WAITING_ON_CLIENT" })).toBe(true);
    expect(overdue({ status: "FAILED" })).toBe(true);
    expect(overdue({ dueDate: new Date("2026-12-12T00:00:00Z") })).toBe(false);
    expect(overdue({ status: "COMPLETED" })).toBe(false);
    expect(overdue({ dueDate: null })).toBe(false);
  });
});
