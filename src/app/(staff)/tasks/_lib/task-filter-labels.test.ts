import { describe, expect, it } from "vitest";
import { taskFilterLabels } from "./task-filter-labels";

const base = { view: "table" as const, quick: undefined, status: undefined, companyId: undefined, ownerId: undefined, q: "zz", pipeline: undefined };

describe("taskFilterLabels", () => {
  it("is empty when only a search is set", () => {
    expect(taskFilterLabels(base, null, [])).toEqual([]);
  });
  it("names every filter in plain words", () => {
    const labels = taskFilterLabels(
      { ...base, quick: "overdue", status: "WAITING_ON_CLIENT", companyId: "c1", ownerId: "u1" },
      [{ value: "c1", label: "Maple Pte Ltd" }],
      [{ value: "u1", label: "Mei" }],
    );
    expect(labels).toEqual(["Overdue", "Status: Waiting on client", "Maple Pte Ltd", "Owner: Mei"]);
  });
});
