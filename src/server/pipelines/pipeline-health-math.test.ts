import { describe, expect, it } from "vitest";
import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { computePipelineHealth } from "./pipeline-health-math";
import { stageLimitKey } from "./stage-limit-key";

const NOW = new Date("2026-11-27T04:00:00Z");
const DAY = 86_400_000;

describe("computePipelineHealth", () => {
  it("counts open and overdue tasks", () => {
    const tasks = [
      { id: "t1", status: TaskStatus.IN_PROGRESS, dueDate: new Date("2026-11-20T00:00:00Z") },
      { id: "t2", status: TaskStatus.COMPLETED, dueDate: new Date("2026-11-20T00:00:00Z") },
      { id: "t3", status: TaskStatus.NOT_STARTED, dueDate: new Date("2026-12-01T00:00:00Z") },
    ];
    const health = computePipelineHealth({ tasks, stages: [], now: NOW });
    expect(health).toEqual({ openTasks: 2, overdueTasks: 1, stages: [] });
  });

  it("averages completed stage durations and counts open tasks per stage", () => {
    const tasks = [{ id: "t1", status: TaskStatus.IN_PROGRESS, dueDate: null }];
    const start = new Date(NOW.getTime() - 10 * DAY);
    const stages = [
      { taskId: "t1", name: "Profile", position: 1, status: TaskStageStatus.COMPLETED, startedAt: start, completedAt: new Date(start.getTime() + 2 * DAY) },
      { taskId: "t1", name: "Sign", position: 2, status: TaskStageStatus.NOT_STARTED, startedAt: null, completedAt: null },
    ];
    const health = computePipelineHealth({ tasks, stages, now: NOW });
    expect(health.stages).toEqual([
      { name: "Profile", position: 1, openTasks: 0, completedInWindow: 1, averageDays: 2, limitDays: null, overLimit: false },
      { name: "Sign", position: 2, openTasks: 1, completedInWindow: 0, averageDays: null, limitDays: null, overLimit: false },
    ]);
  });

  it("counts a task once, at its current stage", () => {
    const tasks = [{ id: "t1", status: TaskStatus.NOT_STARTED, dueDate: null }];
    const stages = ["A", "B", "C"].map((name, i) => ({ taskId: "t1", name, position: i + 1, status: TaskStageStatus.NOT_STARTED, startedAt: null, completedAt: null }));
    const health = computePipelineHealth({ tasks, stages, now: NOW });
    expect(health.stages.map((s) => s.openTasks)).toEqual([1, 0, 0]);
  });

  it("leaves out stages completed before the window", () => {
    const tasks = [{ id: "t1", status: TaskStatus.COMPLETED, dueDate: null }];
    const old = new Date(NOW.getTime() - 200 * DAY);
    const stages = [{ taskId: "t1", name: "Profile", position: 1, status: TaskStageStatus.COMPLETED, startedAt: old, completedAt: new Date(old.getTime() + DAY) }];
    expect(computePipelineHealth({ tasks, stages, now: NOW }).stages[0]?.averageDays).toBeNull();
  });

  it("carries each stage's limit and flags a stage whose average is over it", () => {
    const tasks = [{ id: "t1", status: TaskStatus.IN_PROGRESS, dueDate: null }];
    const start = new Date(NOW.getTime() - 10 * DAY);
    const stages = [
      { taskId: "t1", name: "Profile", position: 1, status: TaskStageStatus.COMPLETED, startedAt: start, completedAt: new Date(start.getTime() + 3 * DAY) },
      { taskId: "t1", name: "Sign", position: 2, status: TaskStageStatus.COMPLETED, startedAt: start, completedAt: new Date(start.getTime() + 2 * DAY) },
      { taskId: "t1", name: "File", position: 3, status: TaskStageStatus.COMPLETED, startedAt: start, completedAt: new Date(start.getTime() + 9 * DAY) },
    ];
    const limits = new Map([[stageLimitKey(1, "Profile"), 2], [stageLimitKey(2, "Sign"), 2]]);
    const health = computePipelineHealth({ tasks, stages, now: NOW, limits });
    expect(health.stages.map((s) => [s.name, s.limitDays, s.overLimit])).toEqual([
      ["Profile", 2, true],
      ["Sign", 2, false],
      ["File", null, false],
    ]);
  });
});
