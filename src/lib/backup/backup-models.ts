import { BUSINESS_MODELS } from "@/lib/db/business-models";

// Models that a backup leaves out. A backup never contains earlier backups (their rows point at stored files
// that are themselves backup archives).
const EXCLUDED_MODELS: readonly string[] = ["WorkspaceBackup"];

// Every workspace-scoped model that a backup exports, in the order they are written.
export function backupModelNames(): string[] {
  return BUSINESS_MODELS.filter((model) => !EXCLUDED_MODELS.includes(model));
}
