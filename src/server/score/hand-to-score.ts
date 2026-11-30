import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { buildTriggerBody } from "@/lib/score/build-trigger-body";
import { deriveWebhookId } from "@/lib/score/derive-webhook-id";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertScorePerson } from "./assert-score-person";
import { buildHandPayload } from "./build-hand-payload";
import { callScoreTrigger } from "./call-score-trigger";
import { loadScoreTrigger } from "./load-score-trigger";
import { handToScoreSchema } from "./schemas";
import { recordScoreHandoff } from "./record-score-handoff";
import { resourceForKind } from "./resource-for-kind";

export type HandToScoreResult = Pick<ScoreActionState, "jobId" | "queueId"> & { status: "SENT" | "QUEUED" };

// Hands one record to Score: builds the payload from the existing services, sends it through the saved trigger and
// records the job link and a "Handed to Score" audit row. Agents are refused.
export async function handToScore(ctx: Ctx, input: unknown): Promise<HandToScoreResult> {
  const data = parseOrThrow(handToScoreSchema, input);
  assertScorePerson(ctx);
  if (data.resource !== resourceForKind(data.kind)) {
    throw new ValidationError("That record does not match the Score trigger.");
  }
  await loadScoreTrigger(ctx, data.kind);
  const payload = await buildHandPayload(ctx, data.kind, data.resourceId);
  const body = buildTriggerBody(payload, data.kind);
  const outcome = await callScoreTrigger(ctx, {
    kind: data.kind,
    body,
    webhookId: deriveWebhookId({ kind: data.kind, resourceId: data.resourceId, userId: ctx.userId }),
  });
  const queued = outcome.kind === "queued" ? { queueId: outcome.queueId } : null;
  const started = outcome.kind === "started" ? { jobId: outcome.jobId } : null;
  await recordScoreHandoff(ctx, {
    kind: data.kind,
    resource: data.resource,
    resourceId: data.resourceId,
    started,
    queued,
    auditAction: "HANDED_TO_SCORE",
    summary: "Handed to Score: " + payload.title,
  });
  return queued
    ? { status: "QUEUED", queueId: queued.queueId, jobId: null }
    : { status: "SENT", jobId: started?.jobId ?? null, queueId: null };
}
