import { ValidationError } from "@/lib/errors";
import { stageConfigSchemas } from "./schemas";

export type StageActionType =
  | "MANUAL"
  | "COMPANY_PROFILE"
  | "DOCUMENT_GENERATION"
  | "ESIGNING"
  | "FORM_REQUEST"
  | "DOCUMENT_REQUEST"
  | "APPROVAL"
  | "CREATE_SERVICE"
  | "WAIT_UNTIL"
  | "AGENT_STEP";
export type StageOutcomeKind = "COMPANY" | "GENERATED_DOCUMENT" | "ESIGNING_ENVELOPE";

export const DEFAULT_STAGE_ICON: Record<StageActionType, string> = {
  MANUAL: "check",
  COMPANY_PROFILE: "building",
  DOCUMENT_GENERATION: "file-text",
  ESIGNING: "pen",
  FORM_REQUEST: "form",
  DOCUMENT_REQUEST: "clip",
  APPROVAL: "check",
  CREATE_SERVICE: "plus",
  WAIT_UNTIL: "clock",
  AGENT_STEP: "bot",
};

// The one outcome a stage of each action type produces. Manual stages and the request, approval, service, wait and
// agent stages produce none: they keep their own run state on the task stage (linkedRecordId, decision).
export const STAGE_OUTCOME_TYPE: Record<StageActionType, StageOutcomeKind | null> = {
  MANUAL: null,
  COMPANY_PROFILE: "COMPANY",
  DOCUMENT_GENERATION: "GENERATED_DOCUMENT",
  ESIGNING: "ESIGNING_ENVELOPE",
  FORM_REQUEST: null,
  DOCUMENT_REQUEST: null,
  APPROVAL: null,
  CREATE_SERVICE: null,
  WAIT_UNTIL: null,
  AGENT_STEP: null,
};

// Branches in a pipeline version point at stage ids. A task copies them and points at positions instead.
export type StoredBranch = { outcomeType: StageOutcomeKind; goToStageId: string };
export type StoredStageConfig = {
  checklistItems: { label: string; position: number }[];
  branches: StoredBranch[];
  [key: string]: unknown;
};

// Checks the settings for an action type and fills in checklist positions. Throws ValidationError.
export function parseStageActionConfig(actionType: StageActionType, raw: unknown): StoredStageConfig {
  const result = stageConfigSchemas[actionType].safeParse(raw ?? {});
  if (!result.success) {
    throw new ValidationError("Stage settings are invalid", {
      actionConfig: result.error.issues.map((issue) => issue.message),
    });
  }
  const { checklistItems = [], branches = [], ...rest } = result.data;
  return {
    ...rest,
    checklistItems: checklistItems.map((item, position) => ({ label: item.label, position })),
    branches: branches.map((branch) => ({ outcomeType: branch.outcomeType, goToStageId: branch.goToStageId })),
  };
}
