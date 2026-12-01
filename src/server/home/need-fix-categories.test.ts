import { describe, expect, it } from "vitest";
import { needFixCategories } from "./need-fix-categories";

describe("needFixCategories", () => {
  it("names each kind once, in the order it first appears", () => {
    expect(needFixCategories(["failed-batch", "overdue-task", "failed-extraction", "overdue-deadline", "duplicate-charge"])).toEqual(["failed files", "overdue work", "billing gaps"]);
  });

  it("leaves out rows that are not trouble", () => {
    expect(needFixCategories(["week-task", "pending-approval"])).toEqual([]);
  });
});
