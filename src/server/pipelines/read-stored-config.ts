import type { StoredBranch, StoredStageConfig } from "./stage-action-config";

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
