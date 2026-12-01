import { describe, expect, it } from "vitest";
import { groupTasksForBoard } from "./group-tasks-for-board";
import type { TaskRowView } from "./to-task-view";

function row(id: string, status: string, stageName: string | null, stagePosition: number | null): TaskRowView {
  return {
    id,
    title: id,
    companyName: "Kopi Lane Holdings",
    pipelineName: "Client Onboarding",
    status,
    statusLabel: status,
    statusTone: "grey",
    stageName,
    stagePosition,
    stageLabel: stageName ?? "Done",
    ownerName: "Mei Ling Tan",
    dueDate: null,
    dueLabel: "No date",
    latest: "",
  };
}

describe("groupTasksForBoard", () => {
  it("has one Open column and Completed when there are no tasks", () => {
    expect(groupTasksForBoard([]).map((column) => column.label)).toEqual(["Open", "Completed"]);
  });

  it("calls the one column Open when no open task has a stage (ad hoc tasks)", () => {
    const columns = groupTasksForBoard([row("a", "NOT_STARTED", null, null), row("b", "IN_PROGRESS", null, null), row("c", "CANCELLED", null, null)]);
    expect(columns.map((column) => column.label)).toEqual(["Open", "Completed", "Cancelled"]);
    expect(columns[0]?.tasks.map((task) => task.id)).toEqual(["a", "b"]);
  });

  it("makes a column per stage up to the furthest open task and names it after its stage", () => {
    const columns = groupTasksForBoard([
      row("a", "COMPLETED", null, null),
      row("b", "IN_PROGRESS", "E-signing", 4),
      row("c", "NOT_STARTED", "Company profile", 2),
      row("d", "IN_PROGRESS", "Company profile", 2),
    ]);
    expect(columns.map((column) => column.label)).toEqual(["Stage 1", "Company profile", "Stage 3", "E-signing", "Completed"]);
    expect(columns[1]?.tasks.map((task) => task.id)).toEqual(["c", "d"]);
    expect(columns[4]?.tasks.map((task) => task.id)).toEqual(["a"]);
  });

  it("calls a column Stage n when its tasks are at stages with different names, and folds stages past the sixth into the sixth", () => {
    const columns = groupTasksForBoard([row("x", "IN_PROGRESS", "Risk review", 2), row("y", "IN_PROGRESS", "Filing", 2), row("z", "IN_PROGRESS", "Archive", 9)]);
    expect(columns[1]?.label).toBe("Stage 2");
    expect(columns[5]?.tasks.map((task) => task.id)).toEqual(["z"]);
    expect(columns).toHaveLength(7);
  });

  it("keeps cancelled tasks in their own column after Completed", () => {
    const columns = groupTasksForBoard([row("x", "CANCELLED", "Risk review", 3)]);
    expect(columns.map((column) => column.label).slice(-2)).toEqual(["Completed", "Cancelled"]);
  });
});
