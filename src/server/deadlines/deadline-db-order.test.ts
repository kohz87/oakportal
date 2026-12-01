import { describe, expect, it } from "vitest";
import { deadlineDbOrder } from "./deadline-db-order";

describe("deadlineDbOrder", () => {
  it("orders the due date in the database, both ways", () => {
    expect(deadlineDbOrder({ key: "due", dir: "desc" })).toEqual([{ operativeDueDate: "desc" }, { id: "asc" }]);
    expect(deadlineDbOrder({ key: "due", dir: "asc" })).toEqual([{ operativeDueDate: "asc" }, { id: "asc" }]);
  });

  it("orders the period and the filing through the cycle, then by due date", () => {
    expect(deadlineDbOrder({ key: "period", dir: "asc" })).toEqual([{ cycle: { periodKey: "asc" } }, { operativeDueDate: "asc" }, { id: "asc" }]);
    expect(deadlineDbOrder({ key: "deadline", dir: "desc" })).toEqual([{ cycle: { rule: { code: "desc" } } }, { operativeDueDate: "asc" }, { id: "asc" }]);
  });

  it("leaves company and status to the in-memory sort", () => {
    expect(deadlineDbOrder({ key: "company", dir: "asc" })).toBeUndefined();
    expect(deadlineDbOrder({ key: "status", dir: "asc" })).toBeUndefined();
  });
});
