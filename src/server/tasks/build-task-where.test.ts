import { describe, expect, it } from "vitest";
import { buildTaskWhere } from "./build-task-where";

const NOW = new Date("2026-11-27T04:00:00Z");

function conditions(filters: Parameters<typeof buildTaskWhere>[0]): unknown[] {
  return (buildTaskWhere(filters, NOW, "user-1").AND ?? []) as unknown[];
}

describe("buildTaskWhere", () => {
  it("limits Due this week to open tasks", () => {
    const due = conditions({ quick: "dueThisWeek" }).find((c) => JSON.stringify(c).includes("dueDate"));
    expect(due).toMatchObject({ status: { in: ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED"] } });
  });

  it("leaves cancelled tasks out only when asked and no status is chosen", () => {
    expect(conditions({ hideCancelled: true })).toContainEqual({ status: { not: "CANCELLED" } });
    expect(conditions({})).not.toContainEqual({ status: { not: "CANCELLED" } });
    expect(conditions({ hideCancelled: true, status: "CANCELLED" })).toEqual(expect.arrayContaining([{ status: "CANCELLED" }]));
    expect(conditions({ hideCancelled: true, status: "CANCELLED" })).not.toContainEqual({ status: { not: "CANCELLED" } });
  });
});
