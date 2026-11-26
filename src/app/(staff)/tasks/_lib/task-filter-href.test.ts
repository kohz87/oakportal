import { describe, expect, it } from "vitest";
import { buildTaskListHref } from "./task-filter-href";

describe("buildTaskListHref", () => {
  it("returns the bare list when nothing is set", () => {
    expect(buildTaskListHref({})).toBe("/tasks");
  });

  it("keeps the view and quick filter and drops empty values", () => {
    expect(buildTaskListHref({ view: "board", quick: "mine", q: "", status: undefined })).toBe(
      "/tasks?view=board&quick=mine",
    );
  });

  it("encodes the search text", () => {
    expect(buildTaskListHref({ q: "Kopi Lane" })).toBe("/tasks?q=Kopi+Lane");
  });
});
