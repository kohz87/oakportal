// One workspace an import run created, and the person who ran that import at that moment (stored in OakcloudImport.createdWorkspaces).
export type CreatedWorkspaceEntry = { workspaceId: string; createdById: string };

// Reads the stored JSON back into entries; anything malformed is dropped.
export function parseCreatedWorkspaces(value: unknown): CreatedWorkspaceEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: CreatedWorkspaceEntry[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { workspaceId, createdById } = item as Record<string, unknown>;
    if (typeof workspaceId === "string" && typeof createdById === "string") entries.push({ workspaceId, createdById });
  }
  return entries;
}
