import type { AiCompletionRequest } from "./types";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

// Body of an OpenRouter chat completion (OpenAI-compatible shape).
export function buildOpenRouterBody(req: AiCompletionRequest, defaultModel: string) {
  return {
    model: req.model ?? defaultModel,
    messages: req.messages,
    max_tokens: req.maxTokens,
  };
}
