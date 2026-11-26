import { ValidationError } from "@/lib/errors";
import { STAGE_OUTCOME_TYPE, readStoredConfig, type StageActionType } from "./stage-action-config";

export type BranchCheckStage = {
  id: string;
  name: string;
  position: number;
  actionType: StageActionType;
  actionConfig: unknown;
};

// Returns one message per branch that cannot be followed: the outcome does not match the stage,
// the target is not a stage of this version, or the target is not later in the sequence.
export function findBranchErrors(stages: BranchCheckStage[]): string[] {
  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  const errors: string[] = [];
  for (const stage of stages) {
    const branches = readStoredConfig(stage.actionConfig).branches;
    const expected = STAGE_OUTCOME_TYPE[stage.actionType];
    for (const branch of branches) {
      if (expected === null) {
        errors.push(stage.name + ": a manual stage cannot branch.");
        continue;
      }
      if (branch.outcomeType !== expected) {
        errors.push(stage.name + ": a branch must use the outcome " + expected + ".");
      }
      const target = byId.get(branch.goToStageId);
      if (!target) {
        errors.push(stage.name + ": the branch target is not a stage of this version.");
      } else if (target.position <= stage.position) {
        errors.push(stage.name + ": a branch must go to a later stage.");
      }
    }
  }
  return errors;
}

export function assertBranchesValid(stages: BranchCheckStage[]): void {
  const errors = findBranchErrors(stages);
  if (errors.length > 0) throw new ValidationError("The branches in this pipeline are invalid.", { branches: errors });
}
