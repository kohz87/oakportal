import { getAiProvider } from "@/lib/ai/get-ai-provider";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { BIZFILE_MODEL_LABELS, type BizfileModelChoice } from "./bizfile-model-choice";
import { pickConfiguredModel } from "./pick-configured-model";
import { isAiNotSetUp } from "@/lib/ai/is-ai-not-set-up";

// The model id a BizFile read should use, checked against the AI connector: undefined for "auto" (the connector's own
// choice for the purpose) and when no connector is set up yet (the read then reports that). A family the connector has
// no model for is a validation error, so nothing is stored for a model that cannot be used.
export async function resolveBizfileModel(ctx: Ctx, choice: BizfileModelChoice): Promise<string | undefined> {
  if (choice === "auto") return undefined;
  let loaded;
  try {
    loaded = await getAiProvider(ctx);
  } catch (err) {
    if (isAiNotSetUp(err)) return undefined;
    throw err;
  }
  const model = pickConfiguredModel([loaded.defaultModel, ...Object.values(loaded.purposeModels)], choice);
  if (model) return model;
  const label = BIZFILE_MODEL_LABELS[choice];
  throw new ValidationError("The AI connector has no " + label + " model set up. Choose Auto, or add one in Setup › Connectors.", {
    aiModel: ["No " + label + " model is set up."],
  });
}
