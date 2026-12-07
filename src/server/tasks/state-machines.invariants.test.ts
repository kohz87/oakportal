import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { DeadlineOccurrenceStatus } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { nextRequestStatus } from "@/server/requests/next-request-status";
import type { ItemStatus, RequestStatus } from "@/server/requests/request-status-types";
import { deadlineTiming } from "@/server/deadlines/deadline-timing";
import { requestExpiresAt } from "@/server/requests/request-expiry";
import { rateStaleness, RATES_STALE_AFTER_DAYS } from "@/server/fx/rate-staleness";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { assertTaskAcceptsStageChange } from "./assert-task-accepts-stage-change";
import { resumeTargetStatus } from "./resume-target-status";
import { nextTaskStatus, type TaskStatusAction, type TransitionStage } from "./task-transitions";
import { deriveTaskStatus } from "./status";

// State machines, checked for every status and every action (not a sample).
const STATUSES = Object.values(TaskStatus);
const STAGE_STATUSES = Object.values(TaskStageStatus);
const ACTIONS: TaskStatusAction[] = ["pause", "resume", "cancel", "complete", "waitClient", "fail", "retry", "reopen"];

// Every list of up to two stages built from every stage status, required or not, plain or approval stages.
function stageSets(): TransitionStage[][] {
  const stages: TransitionStage[] = [];
  for (const status of STAGE_STATUSES) {
    for (const isRequired of [true, false]) {
      stages.push({ status, isRequired });
      stages.push({ status, isRequired, actionType: "APPROVAL", decision: null });
      stages.push({ status, isRequired, actionType: "APPROVAL", decision: "APPROVED" });
    }
  }
  const sets: TransitionStage[][] = [[]];
  for (const a of stages) {
    sets.push([a]);
    for (const b of stages) sets.push([a, b]);
  }
  return sets;
}
const SETS = stageSets();

function attempt(current: TaskStatus, action: TaskStatusAction, stages: TransitionStage[], previous: TaskStatus | null): TaskStatus | null {
  try {
    return nextTaskStatus(current, action, stages, previous);
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return null;
  }
}

describe("task status machine", () => {
  it("covers 1,333 stage lists: every list of up to two stages built from 6 stage statuses, required or not, plain or approval", () => {
    expect(SETS.length).toBe(1333);
  });

  const previousChoices: (TaskStatus | null)[] = [null, ...STATUSES];

  it("Completed is terminal: no action moves a completed task, for any stages", () => {
    const moved: string[] = [];
    for (const stages of SETS) for (const action of ACTIONS) for (const previous of previousChoices) if (attempt("COMPLETED", action, stages, previous) !== null) moved.push(action + " " + JSON.stringify(stages));
    expect(moved.slice(0, 10)).toEqual([]);
  });

  it("Cancelled can only be reopened, and a reopened task is never straight back to Completed", () => {
    for (const stages of SETS) {
      for (const action of ACTIONS.filter((a) => a !== "reopen")) expect(attempt("CANCELLED", action, stages, null)).toBeNull();
      const reopened = attempt("CANCELLED", "reopen", stages, null);
      expect(reopened).not.toBeNull();
      expect(reopened).not.toBe("COMPLETED");
      expect(reopened).not.toBe("CANCELLED");
    }
  });

  it("each action is allowed only from its own source statuses", () => {
    const allowed: Record<TaskStatusAction, TaskStatus[]> = {
      pause: ["NOT_STARTED", "IN_PROGRESS"],
      waitClient: ["NOT_STARTED", "IN_PROGRESS"],
      fail: ["NOT_STARTED", "IN_PROGRESS", "WAITING_ON_CLIENT"],
      retry: ["FAILED"],
      resume: ["PAUSED", "WAITING_ON_CLIENT"],
      reopen: ["CANCELLED"],
      cancel: ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED"],
      complete: ["NOT_STARTED", "IN_PROGRESS"],
    };
    const mismatches: string[] = [];
    for (const stages of SETS) {
      for (const action of ACTIONS) {
        for (const current of STATUSES) {
          const result = attempt(current, action, stages, null);
          const wrong = allowed[action].includes(current) ? action !== "complete" && result === null : result !== null;
          if (wrong && mismatches.length < 10) mismatches.push(action + " from " + current + " gave " + String(result) + " for " + JSON.stringify(stages));
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("only complete, resume or retry can produce Completed; resume and retry need every stage done or skipped, complete needs every required stage done or skipped and no approval waiting", () => {
    for (const stages of SETS) {
      const allDone = stages.every((s) => s.status === "COMPLETED" || s.status === "SKIPPED");
      for (const action of ACTIONS) {
        for (const current of STATUSES) {
          const result = attempt(current, action, stages, null);
          if (result === "COMPLETED") {
            expect(["complete", "resume", "retry"]).toContain(action);
            if (action === "complete") {
              const approvalOpen = stages.some((s) => s.actionType === "APPROVAL" && s.status !== "COMPLETED" && s.status !== "SKIPPED" && s.decision !== "APPROVED");
              expect(approvalOpen).toBe(false);
              expect(stages.every((s) => !s.isRequired || s.status === "COMPLETED" || s.status === "SKIPPED")).toBe(true);
            } else {
              expect(allDone && stages.length > 0).toBe(true);
            }
          }
        }
      }
    }
  });

  it("stages can only change while the task is Not started or In progress, so a completed task with an open optional stage stays completed", () => {
    for (const status of STATUSES) {
      if (status === "NOT_STARTED" || status === "IN_PROGRESS") expect(() => assertTaskAcceptsStageChange(status)).not.toThrow();
      else expect(() => assertTaskAcceptsStageChange(status)).toThrow(ValidationError);
    }
    const optionalOpen: TransitionStage[] = [{ status: "COMPLETED", isRequired: true }, { status: "NOT_STARTED", isRequired: false }];
    expect(attempt("IN_PROGRESS", "complete", optionalOpen, null)).toBe("COMPLETED");
    expect(deriveTaskStatus(optionalOpen)).toBe("IN_PROGRESS");
  });

  it("the status worked out from stages is never a held status, and an empty task has not started", () => {
    for (const stages of SETS) expect(["PAUSED", "WAITING_ON_CLIENT", "FAILED", "CANCELLED"]).not.toContain(deriveTaskStatus(stages));
    expect(deriveTaskStatus([])).toBe("NOT_STARTED");
  });

  it("a held status is kept by deriveTaskStatus whatever the stages say", () => {
    for (const stages of SETS) for (const held of ["PAUSED", "WAITING_ON_CLIENT", "FAILED", "CANCELLED"] as TaskStatus[]) expect(deriveTaskStatus(stages, held)).toBe(held);
  });

  it("resume never lands on a held status", () => {
    for (const derived of STATUSES.filter((s) => !["PAUSED", "WAITING_ON_CLIENT", "FAILED", "CANCELLED"].includes(s))) {
      for (const previous of [null, ...STATUSES]) expect(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]).toContain(resumeTargetStatus(derived, previous));
    }
  });
});

describe("document request status machine", () => {
  const REQUEST: RequestStatus[] = ["REQUEST_PENDING", "REQUEST_IN_PROGRESS", "REQUEST_WAITING_CLIENT", "REQUEST_RESOLVED", "REQUEST_CANCELLED"];
  const ITEM: ItemStatus[] = ["WAITING", "UPLOADING", "RECEIVED"];
  const LISTS: ItemStatus[][] = [[]];
  for (const a of ITEM) {
    LISTS.push([a]);
    for (const b of ITEM) {
      LISTS.push([a, b]);
      for (const c of ITEM) LISTS.push([a, b, c]);
    }
  }

  it("Cancelled stays cancelled whatever the items do", () => {
    for (const items of LISTS) expect(nextRequestStatus("REQUEST_CANCELLED", items)).toBe("REQUEST_CANCELLED");
  });

  it("every item received resolves a request that is not cancelled, and an empty checklist never resolves", () => {
    for (const current of REQUEST.filter((r) => r !== "REQUEST_CANCELLED")) {
      for (const items of LISTS) {
        const next = nextRequestStatus(current, items);
        expect(next === "REQUEST_RESOLVED").toBe((items.length > 0 && items.every((i) => i === "RECEIVED")) || current === "REQUEST_RESOLVED");
      }
    }
  });

  it("a request never moves back to Pending, and never moves out of Resolved", () => {
    for (const current of REQUEST) for (const items of LISTS) {
      const next = nextRequestStatus(current, items);
      if (current !== "REQUEST_PENDING") expect(next).not.toBe("REQUEST_PENDING");
      if (current === "REQUEST_RESOLVED") expect(next).toBe("REQUEST_RESOLVED");
    }
  });
});

describe("deadline timing, request expiry and rate age", () => {
  const today = "2026-12-07";
  const days: string[] = [];
  for (let n = -400; n <= 400; n += 1) days.push(shiftDayKey(today, n));

  it("an open deadline is overdue, due today or upcoming, exactly one of them, by day order; closed ones have no timing", () => {
    for (const due of days) {
      const timing = deadlineTiming("OPEN", due, today);
      expect(timing).toBe(due < today ? "OVERDUE" : due === today ? "DUE_TODAY" : "UPCOMING");
      for (const status of Object.values(DeadlineOccurrenceStatus).filter((x) => x !== "OPEN")) expect(deadlineTiming(status, due, today)).toBeNull();
    }
  });

  it("a request link lasts at least 30 days from sending and from the due date, and never starts expired", () => {
    const from = new Date("2026-12-07T04:00:00Z");
    fc.assert(
      fc.property(fc.integer({ min: -400, max: 400 }), (n) => {
        const due = new Date(from.getTime() + n * 86_400_000);
        const expires = requestExpiresAt(due, from).getTime();
        expect(expires - from.getTime()).toBeGreaterThanOrEqual(30 * 86_400_000);
        expect(expires - due.getTime()).toBeGreaterThanOrEqual(30 * 86_400_000);
      }),
      { numRuns: 200 },
    );
    expect(requestExpiresAt(null, from).getTime() - from.getTime()).toBe(30 * 86_400_000);
  });

  it("a rate is stale exactly when it is more than 45 days old, never negative in age, and missing counts as stale", () => {
    for (const latest of days) {
      const { daysOld, stale } = rateStaleness(latest, today);
      expect(daysOld! >= 0).toBe(true);
      expect(stale).toBe(daysOld! > RATES_STALE_AFTER_DAYS);
    }
    expect(rateStaleness(null, today)).toEqual({ daysOld: null, stale: true });
  });
});
