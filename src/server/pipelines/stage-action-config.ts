import { ValidationError } from "@/lib/errors";
import { stageConfigSchemas } from "./schemas";

export type StageActionType = "MANUAL" | "COMPANY_PROFILE" | "DOCUMENT_GENERATION" | "ESIGNING";
export type StageOutcomeKind = "COMPANY" | "GENERATED_DOCUMENT" | "ESIGNING_ENVELOPE";

export const DEFAULT_STAGE_ICON: Record<StageActionType, string> = {
  MANUAL: "check",
  COMPANY_PROFILE: "building",
  DOCUMENT_GENERATION: "file-text",
  ESIGNING: "pen",
};

// The one outcome a stage of each action type produces. Manual stages produce none.
export const STAGE_OUTCOME_TYPE: Record<StageActionType, StageOutcomeKind | null> = {
  MANUAL: null,
  COMPANY_PROFILE: "COMPANY",
  DOCUMENT_GENERATION: "GENERATED_DOCUMENT",
  ESIGNING: "ESIGNING_ENVELOPE",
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

// Reads a stored settings value that may be empty or from an older shape.
export function readStoredConfig(value: unknown): StoredStageConfig {
  const base: StoredStageConfig = { checklistItems: [], branches: [] };
  if (typeof value !== "object" || value === null || Array.isArray(value)) return base;
  const record = value as Record<string, unknown>;
  const checklistItems = Array.isArray(record.checklistItems)
    ? (record.checklistItems as StoredStageConfig["checklistItems"])
    : [];
  const branches = Array.isArray(record.branches) ? (record.branches as StoredBranch[]) : [];
  return { ...record, checklistItems, branches };
}
