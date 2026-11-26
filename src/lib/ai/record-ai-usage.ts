import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { AiUsage } from "./types";

export interface AiUsageEntry {
  connectorId: string;
  provider: string;
  purpose: string;
  model: string;
  usage?: AiUsage;
  latencyMs: number;
  // A short code for a failure (never provider text, never anything from the prompt); undefined when the call worked.
  failureCode?: string;
}

// Writes one ConnectorUsageLog row for an AI call: the purpose, model, tokens when the provider returned them, and
// whether it worked. The prompt and the answer are never stored.
export async function recordAiUsage(ctx: Ctx, entry: AiUsageEntry): Promise<void> {
  await getScopedDb(ctx).connectorUsageLog.create({
    data: {
      workspaceId: ctx.workspaceId,
      connectorId: entry.connectorId,
      userId: ctx.userId,
      model: entry.model,
      provider: entry.provider,
      inputTokens: entry.usage?.promptTokens ?? 0,
      outputTokens: entry.usage?.completionTokens ?? 0,
      totalTokens: entry.usage?.totalTokens ?? 0,
      latencyMs: entry.latencyMs,
      operation: entry.purpose,
      success: entry.failureCode === undefined,
      errorMessage: entry.failureCode ?? null,
    },
  });
}
