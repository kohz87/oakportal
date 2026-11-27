import { z } from "zod";

// The AI model choices on the BizFile upload (mockup): "auto" uses the model set in Setup › Connectors; the others
// pick a model of that family from the models the AI connector has set up.
export const BIZFILE_MODEL_CHOICES = ["auto", "mistral", "gpt", "claude", "gemini"] as const;
export type BizfileModelChoice = (typeof BIZFILE_MODEL_CHOICES)[number];

export const bizfileModelChoiceSchema = z.enum(BIZFILE_MODEL_CHOICES, { error: "Choose one of the listed AI models." });

export const BIZFILE_MODEL_LABELS: Record<BizfileModelChoice, string> = {
  auto: "Auto (recommended)",
  mistral: "Mistral OCR",
  gpt: "GPT",
  claude: "Claude",
  gemini: "Gemini",
};
