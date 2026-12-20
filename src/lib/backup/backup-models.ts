import { BUSINESS_MODELS } from "@/lib/db/business-models";

// Models that a backup leaves out. A backup never contains earlier backups (their rows point at stored files
// that are themselves backup archives). The ACRA mirror and its sync state are a public register that the next sync downloads
// again (Oakcloud leaves them out too), and the mirror is large enough to hold a backup back.
// The two ACRA models, which an older backup may still list (they are skipped when it is opened).
export const ACRA_MODELS: readonly string[] = ["AcraEntity", "AcraSyncState"];
export const EXCLUDED_MODELS: readonly string[] = ["WorkspaceBackup", ...ACRA_MODELS];

// Every workspace-scoped model that a backup exports, in the order they are written.
export function backupModelNames(): string[] {
  return BUSINESS_MODELS.filter((model) => !EXCLUDED_MODELS.includes(model));
}
