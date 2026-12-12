import { describe, expect, it } from "vitest";
import { isTaskOverdue } from "./is-task-overdue";

const now = new Date("2026-12-11T17:00:00Z"); // already 12 Dec in Singapore

describe("isTaskOverdue", () => {
  it("uses the Singapore day, so a task due 11 Dec (UTC) is late on 12 Dec in Singapore", () => {
    expect(isTaskOverdue("IN_PROGRESS", new Date("2026-12-11T00:00:00Z"), now)).toBe(true);
  });

  it("is not late on the Singapore day it is due", () => {
    expect(isTaskOverdue("IN_PROGRESS", new Date("2026-12-12T00:00:00Z"), now)).toBe(false);
  });

  it.each(["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED"])("counts a %s task due earlier as overdue", (status) => {
    expect(isTaskOverdue(status, new Date("2026-10-31T00:00:00Z"), now)).toBe(true);
  });

  it.each(["COMPLETED", "CANCELLED"])("does not count a %s task as overdue", (status) => {
    expect(isTaskOverdue(status, new Date("2026-10-31T00:00:00Z"), now)).toBe(false);
  });

  it("is never overdue without a due date", () => {
    expect(isTaskOverdue("IN_PROGRESS", null, now)).toBe(false);
  });
});
