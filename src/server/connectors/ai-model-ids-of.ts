// The distinct models an AI connector uses: the default and every purpose model.
export function aiModelIdsOf(config: { defaultModel: string; purposeModels: Record<string, string> }): string[] {
  const ids = [config.defaultModel, ...Object.values(config.purposeModels)].filter((id) => id.length > 0);
  return [...new Set(ids)];
}
