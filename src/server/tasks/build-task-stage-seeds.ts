import type { StageActionType, StoredStageConfig } from "@/server/pipelines/stage-action-config";
import { readStoredConfig } from "@/server/pipelines/read-stored-config";
import type { TaskBranch } from "./read-task-branches";

export type SeedSourceStage = {
  id: string;
  name: string;
  description: string | null;
  position: number;
  actionType: StageActionType;
  icon: string;
  isRequired: boolean;
  actionConfig: unknown;
};

export type TaskStageSeed = {
  name: string;
  description: string | null;
  position: number;
  actionType: StageActionType;
  icon: string;
  isRequired: boolean;
  checklist: string[];
  actionConfig: { branches: TaskBranch[]; [key: string]: unknown };
};

// Turns the stages of a published version into the rows a new task needs. Branch targets become positions,
// because a task's stages get their own ids and are found by position.
export function buildTaskStageSeeds(stages: readonly SeedSourceStage[]): TaskStageSeed[] {
  const positionById = new Map(stages.map((stage) => [stage.id, stage.position]));
  return stages.map((stage) => {
    const config: StoredStageConfig = readStoredConfig(stage.actionConfig);
    const branches = config.branches.flatMap((branch) => {
      const goToPosition = positionById.get(branch.goToStageId);
      return goToPosition === undefined ? [] : [{ outcomeType: branch.outcomeType, goToPosition }];
    });
    return {
      name: stage.name,
      description: stage.description,
      position: stage.position,
      actionType: stage.actionType,
      icon: stage.icon,
      // An Approval stage is always required, even in a version published before that rule.
      isRequired: stage.isRequired || stage.actionType === "APPROVAL",
      checklist: config.checklistItems.map((item) => item.label),
      actionConfig: { ...config, branches },
    };
  });
}
