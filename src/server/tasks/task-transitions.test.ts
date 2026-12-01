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

  it("resumes only a paused task or one waiting on the client, and works the status out again", () => {
    expect(nextTaskStatus(TaskStatus.PAUSED, "resume", DONE)).toBe(TaskStatus.COMPLETED);
    expect(nextTaskStatus(TaskStatus.WAITING_ON_CLIENT, "resume", OPEN_REQUIRED)).toBe(TaskStatus.NOT_STARTED);
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "resume", DONE)).toThrow(ValidationError);
    expect(() => nextTaskStatus(TaskStatus.FAILED, "resume", DONE)).toThrow(ValidationError);
  });

  it("resumes to the status the task had before when that is known", () => {
    expect(nextTaskStatus(TaskStatus.PAUSED, "resume", OPEN_REQUIRED, TaskStatus.IN_PROGRESS)).toBe(TaskStatus.IN_PROGRESS);
    expect(nextTaskStatus(TaskStatus.WAITING_ON_CLIENT, "resume", OPEN_REQUIRED, TaskStatus.NOT_STARTED)).toBe(TaskStatus.NOT_STARTED);
    expect(nextTaskStatus(TaskStatus.PAUSED, "resume", DONE, TaskStatus.IN_PROGRESS)).toBe(TaskStatus.COMPLETED);
  });

  it("marks an open task waiting on the client, and refuses a finished or paused one", () => {
    expect(nextTaskStatus(TaskStatus.IN_PROGRESS, "waitClient", OPEN_REQUIRED)).toBe(TaskStatus.WAITING_ON_CLIENT);
    expect(() => nextTaskStatus(TaskStatus.PAUSED, "waitClient", OPEN_REQUIRED)).toThrow(ValidationError);
    expect(() => nextTaskStatus(TaskStatus.COMPLETED, "waitClient", DONE)).toThrow(ValidationError);
  });

  it("fails an open or waiting task, and retries only a failed task, to the status its stages give", () => {
    expect(nextTaskStatus(TaskStatus.IN_PROGRESS, "fail", OPEN_REQUIRED)).toBe(TaskStatus.FAILED);
    expect(nextTaskStatus(TaskStatus.WAITING_ON_CLIENT, "fail", OPEN_REQUIRED)).toBe(TaskStatus.FAILED);
    expect(() => nextTaskStatus(TaskStatus.PAUSED, "fail", OPEN_REQUIRED)).toThrow(ValidationError);
    expect(nextTaskStatus(TaskStatus.FAILED, "retry", OPEN_REQUIRED)).toBe(TaskStatus.NOT_STARTED);
    expect(nextTaskStatus(TaskStatus.FAILED, "retry", DONE)).toBe(TaskStatus.COMPLETED);
    expect(nextTaskStatus(TaskStatus.FAILED, "retry", [{ status: TaskStageStatus.IN_PROGRESS, isRequired: true }])).toBe(TaskStatus.IN_PROGRESS);
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "retry", OPEN_REQUIRED)).toThrow(ValidationError);
  });

  it("reopens only a cancelled task, to the status its stages give", () => {
    expect(nextTaskStatus(TaskStatus.CANCELLED, "reopen", OPEN_REQUIRED)).toBe(TaskStatus.NOT_STARTED);
    expect(nextTaskStatus(TaskStatus.CANCELLED, "reopen", [{ status: TaskStageStatus.IN_PROGRESS, isRequired: true }])).toBe(TaskStatus.IN_PROGRESS);
    // All stages done: it still comes back In progress, never straight to Completed.
    expect(nextTaskStatus(TaskStatus.CANCELLED, "reopen", DONE)).toBe(TaskStatus.IN_PROGRESS);
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "reopen", OPEN_REQUIRED)).toThrow(ValidationError);
    expect(() => nextTaskStatus(TaskStatus.COMPLETED, "reopen", DONE)).toThrow(ValidationError);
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

describe("nextTaskStatus and approvals", () => {
  const undecided = [{ status: TaskStageStatus.NOT_STARTED, isRequired: false, actionType: "APPROVAL", decision: null }];
  it("refuses to complete a task while an approval is undecided, even when the stage is not required", () => {
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "complete", undecided)).toThrow(ValidationError);
    const rejected = [{ status: TaskStageStatus.WAITING, isRequired: false, actionType: "APPROVAL", decision: "REJECTED" }];
    expect(() => nextTaskStatus(TaskStatus.IN_PROGRESS, "complete", rejected)).toThrow(ValidationError);
  });

  it("completes once the approval is approved and closed", () => {
    const approved = [{ status: TaskStageStatus.COMPLETED, isRequired: false, actionType: "APPROVAL", decision: "APPROVED" }];
    expect(nextTaskStatus(TaskStatus.IN_PROGRESS, "complete", approved)).toBe(TaskStatus.COMPLETED);
  });
});

describe("assertTaskAcceptsStageChange", () => {
  it("refuses stage changes on paused, waiting, failed, cancelled and completed tasks", () => {
    expect(() => assertTaskAcceptsStageChange(TaskStatus.WAITING_ON_CLIENT)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.FAILED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.PAUSED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.CANCELLED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.COMPLETED)).toThrow(ValidationError);
    expect(() => assertTaskAcceptsStageChange(TaskStatus.IN_PROGRESS)).not.toThrow();
  });
});
