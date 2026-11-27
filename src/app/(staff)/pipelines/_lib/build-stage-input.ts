import { ValidationError } from "@/lib/errors";
import { STAGE_OUTCOME_TYPE, type StageActionType } from "@/server/pipelines/stage-action-config";
import { STAGE_TYPE_OPTIONS } from "./stage-type-labels";
import { withoutOwnSettings } from "./without-own-settings";

export type StageFormValues = {
  name: string;
  description: string | null;
  actionType: string;
  isRequired: boolean;
  limitDays: number | null;
  branchTargetId: string | undefined;
  checklist: string;
  keptSettings: Record<string, unknown>;
  // The type-specific settings from the form (see readFormSettings); they replace the type's kept settings.
  settings?: Record<string, unknown>;
};

export type StageInput = {
  name: string;
  description: string | null;
  actionType: string;
  isRequired: boolean;
  limitDays: number | null;
  actionConfig: Record<string, unknown>;
};

// Builds the stage input the pipeline services take from the builder form. A branch uses the outcome the stage type produces.
export function buildStageInput(values: StageFormValues): StageInput {
  const option = STAGE_TYPE_OPTIONS.find((item) => item.value === values.actionType);
  if (!option) throw new ValidationError("Choose a stage type.", { actionType: ["Choose a stage type."] });
  const actionType = option.value as StageActionType;
  const outcome = STAGE_OUTCOME_TYPE[actionType];
  if (values.branchTargetId && outcome === null) {
    throw new ValidationError("A manual stage cannot branch.", { branches: ["A manual stage cannot branch."] });
  }
  const checklistItems = values.checklist
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((label) => ({ label }));
  const branches = values.branchTargetId && outcome ? [{ outcomeType: outcome, goToStageId: values.branchTargetId }] : [];
  return {
    name: values.name,
    description: values.description,
    actionType,
    isRequired: values.isRequired,
    limitDays: values.limitDays,
    actionConfig: { ...withoutOwnSettings(values.keptSettings, actionType), ...(values.settings ?? {}), checklistItems, branches },
  };
}
