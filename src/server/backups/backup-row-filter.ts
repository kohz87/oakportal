// Rows a backup leaves out of one model. Stored files that are themselves backup archives are not exported.
export function backupRowFilter(model: string): Record<string, unknown> {
  return model === "StoredFile" ? { workspaceBackups: { none: {} } } : {};
}
