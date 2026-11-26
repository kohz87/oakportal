import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";

// An enabled default AI connector with one enabled model, for the workspace. The key is made up and never called.
export async function addAiConnector(workspaceId: string): Promise<string> {
  const connector = await db.connector.create({
    data: {
      workspaceId,
      type: "AI",
      name: "OpenRouter (made up)",
      provider: "openrouter",
      isDefault: true,
      status: "ENABLED",
      configEncrypted: encryptText(
        JSON.stringify({ provider: "openrouter", apiKey: "sk-made-up-key", defaultModel: "openai/gpt-4o-mini", purposeModels: {} }),
      ),
    },
  });
  await db.connectorModelConfig.create({
    data: { workspaceId, connectorId: connector.id, modelId: "anthropic/made-up-model", isEnabled: true },
  });
  return connector.id;
}
