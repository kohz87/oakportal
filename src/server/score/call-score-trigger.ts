import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { ValidationError } from "@/lib/errors";
import { sendTrigger } from "@/lib/score/send-trigger";
import { parseTriggerResponse, type TriggerOutcome } from "@/lib/score/parse-trigger-response";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import { loadScoreTrigger } from "./load-score-trigger";
import { recordTriggerStatus } from "./record-trigger-status";
import { ScoreCallError } from "./score-call-error";

// Calls one saved trigger with a signed body. Records the outcome on the trigger, then returns started or queued,
// or throws ScoreCallError for a refusal or a failure.
export async function callScoreTrigger(
  ctx: Ctx,
  input: { kind: ScoreTriggerKindName; body: string; webhookId?: string },
): Promise<Exclude<TriggerOutcome, { kind: "failed" }>> {
  const trigger = await loadScoreTrigger(ctx, input.kind);
  let secret: string;
  try {
    secret = decryptText(trigger.secretEncrypted);
  } catch {
    throw new ValidationError("The saved Score secret cannot be read. Enter it again in Setup › MCP.");
  }
  const result = await sendTrigger({ triggerUrl: trigger.triggerUrl, secret, body: input.body, webhookId: input.webhookId });
  if (!result.ok) {
    await recordTriggerStatus(ctx, input.kind, result.reason);
    throw new ScoreCallError(result.message, result.reason);
  }
  const outcome = parseTriggerResponse(result.status, result.bodyText);
  if (outcome.kind === "failed") {
    await recordTriggerStatus(ctx, input.kind, outcome.code);
    throw new ScoreCallError(outcome.message, outcome.code);
  }
  await recordTriggerStatus(ctx, input.kind, outcome.kind);
  return outcome;
}
