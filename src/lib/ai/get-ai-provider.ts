import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { aiConnectorConfigSchema } from "./ai-connector-config-schema";
import { createOpenRouterProvider } from "./openrouter-provider";
import type { AiProvider } from "./types";

export interface LoadedAiProvider {
  provider: AiProvider;
  connectorId: string;
  defaultModel: string;
  purposeModels: Record<string, string>;
}

// Loads the workspace's default AI connector and builds its provider. Only OpenRouter is available now.
export async function getAiProvider(ctx: Ctx): Promise<LoadedAiProvider> {
  const connector = await getScopedDb(ctx).connector.findFirst({
    where: { type: "AI", isDefault: true, status: "ENABLED" },
  });
  if (!connector) {
    throw new AppError("No AI connector is set up yet. Add one in Setup › Connectors.", "AI_NOT_SET_UP", 422);
  }
  const parsed = aiConnectorConfigSchema.safeParse(JSON.parse(decryptText(connector.configEncrypted)));
  if (!parsed.success) {
    throw new AppError("AI connector settings are incomplete. Check them in Setup › Connectors.", "AI_INVALID", 422);
  }
  const { provider, apiKey, defaultModel, purposeModels } = parsed.data;
  if (provider !== "openrouter") {
    throw new AppError("The " + provider + " AI provider is not available yet.", "AI_PROVIDER_UNAVAILABLE", 422);
  }
  return {
    provider: createOpenRouterProvider({ apiKey, defaultModel }),
    connectorId: connector.id,
    defaultModel,
    purposeModels,
  };
}
