export interface PurposeModelConfig {
  defaultModel: string;
  purposeModels?: Record<string, string>;
}

// The model for one purpose: the purpose's own model when the connector sets one, else the default model.
export function resolvePurposeModel(config: PurposeModelConfig, purpose: string): string {
  const own = config.purposeModels?.[purpose];
  return own && own.length > 0 ? own : config.defaultModel;
}
