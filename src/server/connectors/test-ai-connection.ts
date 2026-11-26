import type { z } from "zod";
import { createOpenRouterProvider } from "@/lib/ai/openrouter-provider";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { aiValuesSchema } from "./provider-schemas";
import { PROVIDER_NAMES } from "./provider-labels";

type AiValues = z.output<typeof aiValuesSchema>;

// A tiny completion through the same provider code the app uses. Only OpenRouter is available so far.
export async function testAiConnection(settings: AiValues): Promise<ConnectorTestOutcome> {
  if (settings.provider !== "openrouter") {
    const name = PROVIDER_NAMES[settings.provider] ?? settings.provider;
    return { ok: false, message: "The " + name + " AI provider is not available yet." };
  }
  const provider = createOpenRouterProvider({ apiKey: settings.apiKey, defaultModel: settings.defaultModel });
  try {
    const result = await provider.complete({
      messages: [{ role: "user", content: "Reply with the word OK." }],
      maxTokens: 8,
    });
    return { ok: true, message: "The model " + result.model + " answered." };
  } catch {
    return { ok: false, message: "The AI provider did not answer. Check the API key and the default model." };
  }
}
