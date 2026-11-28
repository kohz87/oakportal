import { describe, expect, it } from "vitest";
import { buildTaskListHref } from "./task-filter-href";
import { readTaskListFilters } from "./read-task-list-filters";

describe("board pipeline in the link", () => {
  it("is kept on the board and read back", () => {
    const href = buildTaskListHref({ view: "board", pipeline: "Annual compliance" });
    expect(href).toBe("/tasks?view=board&pipeline=Annual+compliance");
    expect(readTaskListFilters({ view: "board", pipeline: "Annual compliance" }).pipeline).toBe("Annual compliance");
  });
  it("is left out of the table link", () => {
    expect(buildTaskListHref({ view: "table", pipeline: "Annual compliance" })).toBe("/tasks");
  });
});
