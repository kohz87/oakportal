import type { AiCompletionRequest, AiCompletionResult, AiProvider } from "./types";
import { buildOpenRouterBody, OPENROUTER_URL } from "./openrouter-request";
import { openRouterResponseSchema } from "./openrouter-response-schema";

export interface OpenRouterConfig {
  apiKey: string;
  defaultModel: string;
  // Injected in tests. Defaults to the global fetch at call time.
  fetchImpl?: typeof fetch;
}

// AI provider for OpenRouter chat completions.
export function createOpenRouterProvider(config: OpenRouterConfig): AiProvider {
  return {
    id: "openrouter",
    async complete(req: AiCompletionRequest): Promise<AiCompletionResult> {
      const doFetch = config.fetchImpl ?? globalThis.fetch;
      const res = await doFetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + config.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildOpenRouterBody(req, config.defaultModel)),
        signal: req.signal,
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new Error("OpenRouter request failed with HTTP " + res.status + ": " + detail);
      }
      const parsed = openRouterResponseSchema.safeParse(await res.json());
      if (!parsed.success) throw new Error("OpenRouter returned an unexpected response.");
      const usage = parsed.data.usage;
      return {
        text: parsed.data.choices[0].message.content ?? "",
        model: parsed.data.model,
        usage: usage
          ? {
              promptTokens: usage.prompt_tokens,
              completionTokens: usage.completion_tokens,
              totalTokens: usage.total_tokens,
            }
          : undefined,
      };
    },
  };
}
