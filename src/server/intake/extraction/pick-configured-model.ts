import type { BizfileModelChoice } from "./bizfile-model-choice";

// The first model the AI connector has set up (its default model, then each purpose's model) whose id names the chosen
// family, for example "openai/gpt-4o" for "gpt". Null when the connector has none, or when the choice is "auto".
export function pickConfiguredModel(configured: readonly string[], choice: BizfileModelChoice): string | null {
  if (choice === "auto") return null;
  return configured.find((model) => model.toLowerCase().includes(choice)) ?? null;
}
