// Names of the workspaces in a saved preview that already exist in this install (a re-import writes into them). The preview is
// stored as JSON, so every field is checked. Reports saved before "existed" was recorded name none.
export function existingWorkspaceNames(report: unknown): string[] {
  const workspaces = (report as { workspaces?: unknown } | null)?.workspaces;
  if (!Array.isArray(workspaces)) return [];
  const names: string[] = [];
  for (const entry of workspaces as { existed?: unknown; name?: unknown; slug?: unknown }[]) {
    if (entry?.existed !== true) continue;
    names.push(typeof entry.name === "string" && entry.name !== "" ? entry.name : String(entry.slug ?? "a workspace"));
  }
  return names;
}
