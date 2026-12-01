// The note for a template-file restore run in a workspace the backup does not hold. When the backup's data is in workspaces the
// person can switch to, it names them; otherwise it only says there is nothing here.
export function noWorkspaceDataNote(names: readonly string[]): string {
  if (names.length === 0) return "Template files: this backup has no data for this workspace.";
  if (names.length === 1) return "Template files: this backup's data is in the " + names[0] + " workspace. Switch to it and run again.";
  const head = names.slice(0, -1).join(", ");
  return "Template files: this backup's data is in the " + head + " and " + names[names.length - 1] + " workspaces. Switch to one of them and run again.";
}
