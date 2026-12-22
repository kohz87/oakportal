import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { completeRequestSchema } from "./complete-request-schema";
import { getAiProvider } from "./get-ai-provider";
import { recordAiUsage } from "./record-ai-usage";
import { resolvePurposeModel } from "./resolve-purpose-model";
import type { AiCompletionResult, AiMessage } from "./types";

export interface CompleteOptions {
  purpose: string;
  messages: AiMessage[];
  model?: string;
  maxTokens?: number;
  // Ends the request when it fires.
  signal?: AbortSignal;
}

// Runs one AI completion for the workspace. Every attempt counts on the connector and writes a usage row (purpose,
// model, tokens if returned, worked or failed; never the prompt), whether or not the provider answered.
export async function complete(ctx: Ctx, options: CompleteOptions): Promise<AiCompletionResult> {
  const input = parseOrThrow(completeRequestSchema, options);
  const loaded = await getAiProvider(ctx);
  const model = input.model ?? resolvePurposeModel(loaded, input.purpose);
  const started = Date.now();
  let result: AiCompletionResult | undefined;
  let failureCode: string | undefined;
  try {
    result = await loaded.provider.complete({ model, messages: input.messages, maxTokens: input.maxTokens, signal: options.signal });
    logger.info("ai completion", { purpose: input.purpose, connectorId: loaded.connectorId, model: result.model });
    return result;
  } catch (err) {
    failureCode = err instanceof Error ? err.name : "UnknownError";
    throw err;
  } finally {
    await getScopedDb(ctx).connector.update({
      where: { id: loaded.connectorId },
      data: { calls: { increment: 1 }, lastUsedAt: new Date() },
    });
    await recordAiUsage(ctx, {
      connectorId: loaded.connectorId,
      provider: loaded.provider.id,
      purpose: input.purpose,
      model: result?.model ?? model,
      usage: result?.usage,
      latencyMs: Date.now() - started,
      failureCode,
    });
  }
}
