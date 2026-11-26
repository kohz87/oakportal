import { describe, expect, it } from "vitest";
import { readTaskListFilters } from "./read-task-list-filters";

describe("readTaskListFilters", () => {
  it("defaults to the table with no filters", () => {
    expect(readTaskListFilters({})).toEqual({
      view: "table",
      quick: undefined,
      status: undefined,
      companyId: undefined,
      ownerId: undefined,
      q: "",
    });
  });

  it("reads the board view, quick filter and search text", () => {
    const filters = readTaskListFilters({ view: "board", quick: "overdue", q: "  Harbourline " });
    expect(filters.view).toBe("board");
    expect(filters.quick).toBe("overdue");
    expect(filters.q).toBe("Harbourline");
  });

  it("ignores unknown quick filters and statuses", () => {
    const filters = readTaskListFilters({ quick: "everything", status: "DONE" });
    expect(filters.quick).toBeUndefined();
    expect(filters.status).toBeUndefined();
  });

  it("takes the first value of a repeated parameter", () => {
    expect(readTaskListFilters({ company: ["c1", "c2"] }).companyId).toBe("c1");
  });
});
