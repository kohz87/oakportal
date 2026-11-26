import type { TaskStageStatus } from "@/generated/prisma/client";
import type { StageOutcomeKind } from "@/server/pipelines/stage-action-config";
import type { TaskBranch } from "./read-task-branches";

export type PlanStage = { id: string; position: number; status: TaskStageStatus };
export type BranchPlan = { skipIds: string[]; nextPosition: number | null };

// Decides what follows a completed stage. With a branch for the outcome, the open stages strictly between
// the completed stage and the branch target are skipped and the target is next. Without one, the next position is next.
export function resolveBranchPlan(input: {
  stages: readonly PlanStage[];
  completedPosition: number;
  branches: readonly TaskBranch[];
  outcomeType: StageOutcomeKind | null;
}): BranchPlan {
  const later = input.stages
    .filter((stage) => stage.position > input.completedPosition)
    .sort((a, b) => a.position - b.position);
  const branch = input.outcomeType
    ? input.branches.find((candidate) => candidate.outcomeType === input.outcomeType)
    : undefined;
  if (!branch) {
    return { skipIds: [], nextPosition: later[0]?.position ?? null };
  }
  const skipIds = later
    .filter((stage) => stage.position < branch.goToPosition && stage.status === "NOT_STARTED")
    .map((stage) => stage.id);
  return { skipIds, nextPosition: branch.goToPosition };
}
