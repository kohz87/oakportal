import { describe, expect, it } from "vitest";
import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { assertTaskAcceptsStageChange } from "./assert-task-accepts-stage-change";
import { nextTaskStatus } from "./task-transitions";

const OPEN_REQUIRED = [{ status: TaskStageStatus.NOT_STARTED, isRequired: true }];
const DONE = [{ status: TaskStageStatus.COMPLETED, isRequired: true }];

describe("nextTaskStatus", () => {
  it("pauses an open task and not a paused one", () => {
    expect(nextTaskStatus(TaskStatus.IN_PROGRESS, "pause", OPEN_REQUIRED)).toBe(TaskStatus.PAUSED);
    expect(() => nextTaskStatus(TaskStatus.PAUSED, "pause", OPEN_REQUIRED)).toThrow(ValidationError);
  });

  it("resumes only a paused task, and works the status out again", () => {
    expect(nextTaskStatus(TaskStatus.PAUSED, "resume", DONE)).toBe(TaskStatus.COMPLETED);
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "resume", DONE)).toThrow(ValidationError);
  });

  it("cancels anything not already finished", () => {
    expect(nextTaskStatus(TaskStatus.PAUSED, "cancel", OPEN_REQUIRED)).toBe(TaskStatus.CANCELLED);
    expect(() => nextTaskStatus(TaskStatus.COMPLETED, "cancel", DONE)).toThrow(ValidationError);
  });

  it("completes only when every required stage is closed", () => {
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "complete", OPEN_REQUIRED)).toThrow(ValidationError);
    const optionalOpen = [
      { status: TaskStageStatus.COMPLETED, isRequired: true },
      { status: TaskStageStatus.NOT_STARTED, isRequired: false },
    ];
    expect(nextTaskStatus(TaskStatus.IN_PROGRESS, "complete", optionalOpen)).toBe(TaskStatus.COMPLETED);
  });
});

describe("assertTaskAcceptsStageChange", () => {
  it("refuses stage changes on paused, cancelled and completed tasks", () => {
    expect(() => assertTaskAcceptsStageChange(TaskStatus.PAUSED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.CANCELLED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.COMPLETED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.IN_PROGRESS)).not.toThrow();
  });
});
