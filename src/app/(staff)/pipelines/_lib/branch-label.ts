import type { StoredBranch } from "@/server/pipelines/stage-action-config";

// A short description of a stage's branches, for the builder. Null when the stage has none.
export function branchLabel(branches: readonly StoredBranch[], stageNames: ReadonlyMap<string, string>): string | null {
  if (branches.length === 0) return null;
  return branches
    .map((branch) => "Branch to " + (stageNames.get(branch.goToStageId) ?? "a removed stage"))
    .join(", ");
}
