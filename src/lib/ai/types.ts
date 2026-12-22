export type AiRole = "system" | "user" | "assistant";

export interface AiMessage {
  role: AiRole;
  content: string;
}

export interface AiCompletionRequest {
  model?: string;
  messages: AiMessage[];
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface AiUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AiCompletionResult {
  text: string;
  model: string;
  usage?: AiUsage;
}

export interface AiProvider {
  readonly id: string;
  complete(req: AiCompletionRequest): Promise<AiCompletionResult>;
}
