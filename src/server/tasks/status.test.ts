import { describe, expect, it } from "vitest";
import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { deriveTaskStatus } from "./status";

describe("deriveTaskStatus", () => {
  it("is NOT_STARTED when no stage has moved, or there are no stages", () => {
    expect(deriveTaskStatus([])).toBe(TaskStatus.NOT_STARTED);
    expect(deriveTaskStatus([{ status: TaskStageStatus.NOT_STARTED }])).toBe(TaskStatus.NOT_STARTED);
  });

  it("is COMPLETED when every stage is completed or skipped", () => {
    const stages = [{ status: TaskStageStatus.COMPLETED }, { status: TaskStageStatus.SKIPPED }];
    expect(deriveTaskStatus(stages)).toBe(TaskStatus.COMPLETED);
  });

  it("is IN_PROGRESS while some stage is open", () => {
    const stages = [{ status: TaskStageStatus.COMPLETED }, { status: TaskStageStatus.NOT_STARTED }];
    expect(deriveTaskStatus(stages)).toBe(TaskStatus.IN_PROGRESS);
  });

  it("keeps PAUSED and CANCELLED whatever the stages say", () => {
    const done = [{ status: TaskStageStatus.COMPLETED }];
    expect(deriveTaskStatus(done, TaskStatus.PAUSED)).toBe(TaskStatus.PAUSED);
    expect(deriveTaskStatus(done, TaskStatus.CANCELLED)).toBe(TaskStatus.CANCELLED);
  });
});
