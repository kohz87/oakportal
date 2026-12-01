import { createBackupFilesPort } from "../../../../scripts/migration/migrate/source/backup/backup-files-port";
import { openOakcloudBackup } from "../oakcloud-backup/open-oakcloud-backup";
import { restoreWorkspaceTemplateFiles } from "./restore-workspace-template-files";
import type { TemplateFilesRestoreResult } from "./template-files-restore-result";

const ZERO = { found: 0, copied: 0, present: 0, differs: 0, missing: 0, tooLarge: 0, mismatch: 0, refused: 0 };
const NONE = { templates: ZERO, generated: ZERO };

// Opens the backup (a wrong password or damaged file throws) and copies the Word files (templates, partials, generated documents) missing from storage for the
// one workspace the person is acting in, if the backup holds it. Other workspaces in the backup are only counted. Existing files are
// never replaced and no database row changes.
export async function restoreTemplateFiles(input: { backupPath: string; password: string; stagingRoot: string; workspaceId: string }): Promise<TemplateFilesRestoreResult> {
  const handle = await openOakcloudBackup(input.backupPath, input.password, { stagingRoot: input.stagingRoot });
  try {
    const listed = handle.manifest.workspaces;
    const inBackup = listed.some((workspace) => workspace.id === input.workspaceId);
    const counts = inBackup ? await restoreWorkspaceTemplateFiles(input.workspaceId, createBackupFilesPort(handle)) : NONE;
    const others = listed.filter((workspace) => workspace.id !== input.workspaceId);
    return { counts, inBackup, otherWorkspaces: others.length, otherWorkspaceIds: others.map((workspace) => workspace.id) };
  } finally {
    await handle.dispose();
  }
}
