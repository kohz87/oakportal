import type { WordFileCounts } from "./template-file-types";

// What a restore did for the acting workspace: the counts (template files and generated documents' Word files), whether the backup
// holds this workspace at all, and how many other workspaces in the backup were left alone.
export type TemplateFilesRestoreResult = { counts: WordFileCounts; inBackup: boolean; otherWorkspaces: number };
