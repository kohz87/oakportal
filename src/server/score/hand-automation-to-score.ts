import { SCORE_INSTRUCTION_PREFIX } from "@/lib/automations/score-instruction-limits";
import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { buildTriggerBody } from "@/lib/score/build-trigger-body";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import { automationWebhookId } from "./automation-webhook-id";
import { callScoreTrigger } from "./call-score-trigger";
import { loadScoreTrigger } from "./load-score-trigger";
import { buildAutomationPayload } from "./payloads/build-automation-payload";

// The four kinds an automation step can hand to Score ("What to hand to Score": a company, an intake item, a task or a vault copy). Ask Score and
// the overdue and declined kinds are not on the list.
export type AutomationHandKind = Extract<ScoreTriggerKindName, "HAND_COMPANY" | "INTAKE_ITEM" | "PIPELINE_STEP" | "VAULT_DOCUMENT">;

export type AutomationHandOutcome = { kind: "started"; jobId: string | null } | { kind: "queued"; queueId: string };

export interface HandAutomationInput {
  kind: AutomationHandKind;
  resourceId: string;
  effectKey: string;
  instruction: string;
}

// Sends one record to Score for an automation step. Only an automation ctx may call it (assertAutomationCtx), so a person's request cannot
// borrow this path. The instruction is the first detail line, as the pipeline payload does it. The webhook id comes from the effect key.
// It writes no link row: recordAutomationScoreLink does that under the step's claim. Score's refusals come back as ScoreCallError.
export async function handAutomationToScore(ctx: Ctx, input: HandAutomationInput): Promise<AutomationHandOutcome> {
  assertAutomationCtx(ctx);
  await loadScoreTrigger(ctx, input.kind);
  const payload = await buildAutomationPayload(ctx, input.kind, input.resourceId);
  const details = [SCORE_INSTRUCTION_PREFIX + input.instruction, ...(payload.details ?? [])];
  const body = buildTriggerBody({ ...payload, details }, input.kind);
  const outcome = await callScoreTrigger(ctx, { kind: input.kind, body, webhookId: automationWebhookId(input.effectKey) });
  return outcome.kind === "queued" ? { kind: "queued", queueId: outcome.queueId } : { kind: "started", jobId: outcome.jobId };
}
