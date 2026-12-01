import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/client";
import { resumeTargetStatus } from "./resume-target-status";

describe("resumeTargetStatus", () => {
  it("goes back to the status the task had before", () => {
    expect(resumeTargetStatus(TaskStatus.NOT_STARTED, TaskStatus.NOT_STARTED)).toBe(TaskStatus.NOT_STARTED);
    expect(resumeTargetStatus(TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS)).toBe(TaskStatus.IN_PROGRESS);
    expect(resumeTargetStatus(TaskStatus.IN_PROGRESS, TaskStatus.IN_PROGRESS)).toBe(TaskStatus.IN_PROGRESS);
  });

  it("moves a task that had not started on once its stages have begun", () => {
    expect(resumeTargetStatus(TaskStatus.IN_PROGRESS, TaskStatus.NOT_STARTED)).toBe(TaskStatus.IN_PROGRESS);
  });

  it("completes a task whose stages are all done", () => {
    expect(resumeTargetStatus(TaskStatus.COMPLETED, TaskStatus.IN_PROGRESS)).toBe(TaskStatus.COMPLETED);
  });

  it("lets the stages decide when the earlier status is garbled", () => {
    expect(resumeTargetStatus(TaskStatus.IN_PROGRESS, "BOGUS" as TaskStatus)).toBe(TaskStatus.IN_PROGRESS);
    expect(resumeTargetStatus(TaskStatus.NOT_STARTED, "" as TaskStatus)).toBe(TaskStatus.NOT_STARTED);
  });

  it("lets the stages decide when the earlier status is unknown or not an open one", () => {
    expect(resumeTargetStatus(TaskStatus.IN_PROGRESS, null)).toBe(TaskStatus.IN_PROGRESS);
    expect(resumeTargetStatus(TaskStatus.NOT_STARTED, undefined)).toBe(TaskStatus.NOT_STARTED);
    expect(resumeTargetStatus(TaskStatus.NOT_STARTED, TaskStatus.PAUSED)).toBe(TaskStatus.NOT_STARTED);
  });
});
