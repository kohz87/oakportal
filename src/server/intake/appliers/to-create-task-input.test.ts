import { describe, expect, it } from "vitest";
import { toCreateTaskInput } from "./to-create-task-input";

describe("toCreateTaskInput", () => {
  it("drops the op and nulls and turns the stored due date back into a day", () => {
    const input = toCreateTaskInput({
      op: "createTask",
      title: "File the annual return for Kopi Lane Holdings",
      companyId: "c1",
      description: null,
      dueDate: "2026-12-31T00:00:00.000Z",
      priority: "HIGH",
    });
    expect(input).toEqual({ title: "File the annual return for Kopi Lane Holdings", companyId: "c1", dueDate: "2026-12-31", priority: "HIGH" });
  });

  it("refuses other task operations and empty details", () => {
    expect(() => toCreateTaskInput({ op: "updateTask", taskId: "t1" })).toThrow(/new-task/);
    expect(() => toCreateTaskInput(null)).toThrow(/no details/);
  });
});
