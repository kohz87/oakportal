import { TEMPLATE_FILES_WORKSPACES_PREFIX } from "./template-files-note";

// The note line that keeps the backup's workspace ids (comma separated, no names).
export function backupWorkspacesNote(ids: readonly string[]): string {
  return TEMPLATE_FILES_WORKSPACES_PREFIX + ids.join(",");
}
