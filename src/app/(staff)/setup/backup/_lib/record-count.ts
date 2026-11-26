// Total rows across the models a backup manifest lists. Zero when the manifest is missing or unreadable.
export function recordCount(manifest: unknown): number {
  if (typeof manifest !== "object" || manifest === null || !("models" in manifest)) return 0;
  const models = (manifest as { models: unknown }).models;
  if (typeof models !== "object" || models === null) return 0;
  return Object.values(models).reduce<number>((sum, value) => sum + (typeof value === "number" ? value : 0), 0);
}
