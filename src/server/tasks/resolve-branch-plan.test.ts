import { describe, expect, it } from "vitest";
import { TaskStageStatus } from "@/generated/prisma/client";
import { resolveBranchPlan } from "./resolve-branch-plan";

const stages = [
  { id: "a", position: 1, status: TaskStageStatus.COMPLETED },
  { id: "b", position: 2, status: TaskStageStatus.NOT_STARTED },
  { id: "c", position: 3, status: TaskStageStatus.NOT_STARTED },
  { id: "d", position: 4, status: TaskStageStatus.NOT_STARTED },
];

describe("resolveBranchPlan", () => {
  it("moves to the next position when no branch matches", () => {
    const plan = resolveBranchPlan({ stages, completedPosition: 1, branches: [], outcomeType: "COMPANY" });
    expect(plan).toEqual({ skipIds: [], nextPosition: 2 });
  });

  it("skips the open stages between the completed stage and the branch target", () => {
    const plan = resolveBranchPlan({
      stages,
      completedPosition: 1,
      branches: [{ outcomeType: "COMPANY", goToPosition: 4 }],
      outcomeType: "COMPANY",
    });
    expect(plan).toEqual({ skipIds: ["b", "c"], nextPosition: 4 });
  });

  it("does not skip stages that have already started", () => {
    const started = stages.map((s) => (s.id === "b" ? { ...s, status: TaskStageStatus.IN_PROGRESS } : s));
    const plan = resolveBranchPlan({
      stages: started,
      completedPosition: 1,
      branches: [{ outcomeType: "COMPANY", goToPosition: 3 }],
      outcomeType: "COMPANY",
    });
    expect(plan.skipIds).toEqual([]);
    expect(plan.nextPosition).toBe(3);
  });
});
