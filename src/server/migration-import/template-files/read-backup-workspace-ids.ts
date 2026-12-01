import { TEMPLATE_FILES_WORKSPACES_PREFIX } from "./template-files-note";

// The workspace ids kept by backupWorkspacesNote in a list of run notes; empty when there is no such line.
export function readBackupWorkspaceIds(notes: readonly string[]): string[] {
  const line = notes.find((note) => note.startsWith(TEMPLATE_FILES_WORKSPACES_PREFIX));
  return line ? line.slice(TEMPLATE_FILES_WORKSPACES_PREFIX.length).split(",").filter((id) => id !== "") : [];
}
