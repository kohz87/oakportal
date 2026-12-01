import type { TemplateFileCounts } from "./template-file-types";

// What a restore did for the acting workspace: the counts, whether the backup holds this workspace at all, and how many other
// workspaces in the backup were left alone (and which they are, for the "switch to it" note).
export type TemplateFilesRestoreResult = { counts: TemplateFileCounts; inBackup: boolean; otherWorkspaces: number; otherWorkspaceIds: string[] };
