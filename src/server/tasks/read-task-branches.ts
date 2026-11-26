import type { StageOutcomeKind } from "@/server/pipelines/stage-action-config";

export type TaskBranch = { outcomeType: StageOutcomeKind; goToPosition: number };

const OUTCOMES: readonly string[] = ["COMPANY", "GENERATED_DOCUMENT", "ESIGNING_ENVELOPE"];

// Reads the branches copied into a task stage. Entries that do not match the shape are ignored.
export function readTaskBranches(value: unknown): TaskBranch[] {
  if (typeof value !== "object" || value === null || !("branches" in value)) return [];
  const branches = value.branches;
  if (!Array.isArray(branches)) return [];
  return branches.flatMap((branch: unknown) => {
    if (typeof branch !== "object" || branch === null) return [];
    const outcomeType = "outcomeType" in branch ? branch.outcomeType : undefined;
    const goToPosition = "goToPosition" in branch ? branch.goToPosition : undefined;
    if (typeof outcomeType !== "string" || !OUTCOMES.includes(outcomeType)) return [];
    if (typeof goToPosition !== "number") return [];
    return [{ outcomeType: outcomeType as StageOutcomeKind, goToPosition }];
  });
}
