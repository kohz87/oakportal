import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { listFinancialModelOptions } from "./list-financial-model-options";

// A chosen model must be one the AI connector offers. Returns undefined when no model was chosen (the default is used).
export async function assertFinancialModel(ctx: Ctx, model: string | null | undefined): Promise<string | undefined> {
  if (!model) return undefined;
  const options = await listFinancialModelOptions(ctx);
  if (!options.models.includes(model)) {
    throw new ValidationError("Choose a model from your AI connector.", {
      model: ["This model is not enabled on the AI connector."],
    });
  }
  return model;
}
