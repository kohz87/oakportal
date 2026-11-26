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
  };
}

describe("groupTasksForBoard", () => {
  it("orders stage columns by pipeline position and puts completed last", () => {
    const columns = groupTasksForBoard([
      row("a", "COMPLETED", null, null),
      row("b", "IN_PROGRESS", "E-signing", 3),
      row("c", "NOT_STARTED", "Company profile", 1),
      row("d", "IN_PROGRESS", "Company profile", 1),
    ]);
    expect(columns.map((column) => column.label)).toEqual(["Company profile", "E-signing", "Completed"]);
    expect(columns[0]?.tasks.map((task) => task.id)).toEqual(["c", "d"]);
  });

  it("keeps cancelled tasks in their own column", () => {
    const columns = groupTasksForBoard([row("x", "CANCELLED", "Risk review", 2)]);
    expect(columns.map((column) => column.label)).toEqual(["Cancelled"]);
  });
});
