import type { Ctx } from "@/lib/ctx/types";
import { getAiProvider } from "@/lib/ai/get-ai-provider";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { FinancialModelOptions } from "./financial-types";

// The models the picker offers: the AI connector in use (the default, else the only enabled one) and its default model plus its enabled models. With no AI connector
// set up the list is empty, so the upload panel can still upload without AI.
export async function listFinancialModelOptions(ctx: Ctx): Promise<FinancialModelOptions> {
  await requirePermission(ctx, "vault", "read");
  let loaded;
  try {
    loaded = await getAiProvider(ctx);
  } catch (err) {
    if (err instanceof AppError) return { models: [], defaultModel: null };
    throw err;
  }
  const configured = await getScopedDb(ctx).connectorModelConfig.findMany({
    where: { connectorId: loaded.connectorId, isEnabled: true },
    select: { modelId: true },
  });
  const models = [...new Set([loaded.defaultModel, ...configured.map((row) => row.modelId)])].sort();
  return { models, defaultModel: loaded.defaultModel };
}
