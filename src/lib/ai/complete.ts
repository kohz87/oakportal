import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { completeRequestSchema } from "./complete-request-schema";
import { getAiProvider } from "./get-ai-provider";
import type { AiCompletionResult, AiMessage } from "./types";

export interface CompleteOptions {
  purpose: string;
  messages: AiMessage[];
  model?: string;
  maxTokens?: number;
}

// Runs one AI completion for the workspace. Every attempt counts on the connector,
// whether or not the provider answered.
export async function complete(ctx: Ctx, options: CompleteOptions): Promise<AiCompletionResult> {
  const input = parseOrThrow(completeRequestSchema, options);
  const loaded = await getAiProvider(ctx);
  try {
    const result = await loaded.provider.complete({
      model: input.model,
      messages: input.messages,
      maxTokens: input.maxTokens,
    });
    logger.info("ai completion", { purpose: input.purpose, connectorId: loaded.connectorId, model: result.model });
    return result;
  } finally {
    await getScopedDb(ctx).connector.update({
      where: { id: loaded.connectorId },
      data: { calls: { increment: 1 }, lastUsedAt: new Date() },
    });
  }
}
