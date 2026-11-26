import { describe, expect, it } from "vitest";
import type { HomeItem } from "./home-item";
import { scoreTargetOf } from "./score-target-of-item";

function row(over: Partial<HomeItem>): HomeItem {
  return {
    id: "x", source: "overdue-task", title: "t", context: "c", href: "/", tone: "red", companyId: null,
    companyName: null, dayKey: null, pill: null, scoreDrafted: false, ...over,
  };
}

describe("scoreTargetOf", () => {
  it("maps tasks, deadlines and proposals to their trigger", () => {
    expect(scoreTargetOf(row({ id: "task-t1" }))).toEqual({ kind: "PIPELINE_STEP", resource: "tasks", resourceId: "t1" });
    expect(scoreTargetOf(row({ id: "deadline-d1", source: "overdue-deadline" }))?.kind).toBe("OVERDUE_DEADLINES");
    expect(scoreTargetOf(row({ id: "proposal-p1", source: "pending-approval" }))?.resourceId).toBe("p1");
  });
  it("offers only declined envelopes, never expired ones", () => {
    const envelope = row({ id: "envelope-e1", source: "attention-envelope" });
    expect(scoreTargetOf(envelope)).toBeNull();
    expect(scoreTargetOf({ ...envelope, declined: true })?.kind).toBe("DECLINED_ENVELOPE");
  });
  it("hands billing gaps and overdue requests over by company, and others to nobody", () => {
    expect(scoreTargetOf(row({ source: "coverage-error", companyId: "c1" }))?.resourceId).toBe("c1");
    expect(scoreTargetOf(row({ source: "overdue-request", companyId: null }))).toBeNull();
    expect(scoreTargetOf(row({ source: "failed-connector" }))).toBeNull();
  });
});
