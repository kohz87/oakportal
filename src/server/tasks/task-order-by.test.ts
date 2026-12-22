import { describe, expect, it } from "vitest";
import { isDbSortedTaskKey } from "./is-db-sorted-task-key";
import { taskOrderBy } from "./task-order-by";

describe("taskOrderBy", () => {
  it("keeps the default order (due date, then newest, then id) without a sort", () => {
    expect(taskOrderBy(undefined)).toEqual([{ dueDate: "asc" }, { createdAt: "desc" }, { id: "asc" }]);
  });

  it("orders by title and by due date, tasks with no date last", () => {
    expect(taskOrderBy({ key: "title", dir: "desc" })).toEqual([{ title: "desc" }, { id: "asc" }]);
    expect(taskOrderBy({ key: "dueLabel", dir: "desc" })[0]).toEqual({ dueDate: { sort: "desc", nulls: "last" } });
  });
});

describe("isDbSortedTaskKey", () => {
  it("is true for no sort, title and due date, and false for the columns built from other tables", () => {
    expect(isDbSortedTaskKey(undefined)).toBe(true);
    expect(isDbSortedTaskKey({ key: "title", dir: "asc" })).toBe(true);
    expect(isDbSortedTaskKey({ key: "dueLabel", dir: "asc" })).toBe(true);
    for (const key of ["companyName", "statusLabel", "stageLabel", "ownerName"]) expect(isDbSortedTaskKey({ key, dir: "asc" })).toBe(false);
  });
});
