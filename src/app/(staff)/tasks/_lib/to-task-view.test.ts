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
    const view = toTaskView(listRow({}), new Date("2026-11-27T04:00:00.000Z"));
    expect(view.stageLabel).toBe("Company profile");
    expect(view.stagePosition).toBe(1);
    expect(view.ownerName).toBe("Unassigned");
    expect(view.dueLabel).toBe("Tue 1 Dec");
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
});
