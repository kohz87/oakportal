// Lower-cased, whitespace-collapsed name: one preset per name in a workspace.
export function normalizePresetName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
