import { describe, expect, it } from "vitest";
import { sortRows } from "@/lib/sort/sort-rows";
import { taskSortValue, type TaskSortRow } from "./task-sort-value";

function row(title: string, status: string, company: string | null): TaskSortRow {
  return { title, status, dueDate: null, company: company ? { name: company } : null, owner: null, currentStage: null };
}

const ROWS = [
  row("one", "PAUSED", "Kopi Lane Holdings Pte. Ltd."),
  row("two", "IN_PROGRESS", "Atlas Trading Pte. Ltd."),
  row("three", "WAITING_ON_CLIENT", null),
  row("four", "COMPLETED", "Banyan Works Pte. Ltd."),
  row("five", "NOT_STARTED", "Atlas Trading Pte. Ltd."),
];
const titles = (rows: TaskSortRow[]) => rows.map((r) => r.title);

describe("task sort order", () => {
  it("sorts by company name, keeping tasks with no company last in both directions", () => {
    expect(titles(sortRows(ROWS, { key: "companyName", dir: "asc" }, taskSortValue))).toEqual(["two", "five", "four", "one", "three"]);
    expect(titles(sortRows(ROWS, { key: "companyName", dir: "desc" }, taskSortValue))).toEqual(["one", "four", "two", "five", "three"]);
  });

  it("sorts by the status words the table shows", () => {
    expect(titles(sortRows(ROWS, { key: "statusLabel", dir: "asc" }, taskSortValue))).toEqual(["four", "two", "five", "one", "three"]);
    expect(titles(sortRows(ROWS, { key: "statusLabel", dir: "desc" }, taskSortValue))).toEqual(["three", "one", "five", "two", "four"]);
  });
});
