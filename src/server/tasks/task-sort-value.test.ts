import { describe, expect, it } from "vitest";
import { taskSortValue, type TaskSortRow } from "./task-sort-value";

const ROW: TaskSortRow = {
  title: "Collect bank statements",
  status: "WAITING_ON_CLIENT",
  dueDate: new Date("2026-12-01T00:00:00Z"),
  company: { name: "Kopi Lane Holdings Pte. Ltd." },
  owner: { name: "Mei Ling Tan" },
  currentStage: { name: "Review" },
};

describe("taskSortValue", () => {
  it("gives the words the table shows", () => {
    expect(taskSortValue(ROW, "companyName")).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(taskSortValue(ROW, "statusLabel")).toBe("Waiting on client");
    expect(taskSortValue(ROW, "stageLabel")).toBe("Review");
    expect(taskSortValue(ROW, "ownerName")).toBe("Mei Ling Tan");
    expect(taskSortValue(ROW, "title")).toBe("Collect bank statements");
    expect(taskSortValue(ROW, "dueLabel")).toEqual(ROW.dueDate);
  });

  it("gives nothing for a missing company, owner or stage, and Done for a finished task with no stage", () => {
    const bare = { ...ROW, company: null, owner: null, currentStage: null, dueDate: null };
    expect(taskSortValue(bare, "companyName")).toBeUndefined();
    expect(taskSortValue(bare, "ownerName")).toBeUndefined();
    expect(taskSortValue(bare, "stageLabel")).toBeNull();
    expect(taskSortValue({ ...bare, status: "COMPLETED" }, "stageLabel")).toBe("Done");
    expect(taskSortValue(ROW, "latest")).toBeUndefined();
  });

  it("sorts a completed task that still has its last stage as Done, which is what the table shows", () => {
    expect(taskSortValue({ ...ROW, status: "COMPLETED", currentStage: { name: "File return" } }, "stageLabel")).toBe("Done");
  });
});
