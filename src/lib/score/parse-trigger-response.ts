import { parseJsonObject } from "./parse-json-object";
import { scoreFailureCode } from "./score-failure-code";
import { scoreFailureMessage } from "./score-failure-message";
import { isRetryableScoreFailure } from "./is-retryable-score-failure";

export type TriggerOutcome =
  | { kind: "started"; jobId: string | null }
  | { kind: "queued"; queueId: string }
  | { kind: "failed"; status: number; code: string; message: string; retryable: boolean };

// Reads Score's answer to a trigger call. 200 starts a job (jobId null when a skipped repeat), 202 queues one.
export function parseTriggerResponse(status: number, bodyText: string): TriggerOutcome {
  const body = parseJsonObject(bodyText);
  if (status === 200 && body?.ok === true) {
    return { kind: "started", jobId: typeof body.jobId === "string" ? body.jobId : null };
  }
  if (status === 202 && body?.ok === true && body.queued === true && typeof body.queueId === "string") {
    return { kind: "queued", queueId: body.queueId };
  }
  const code = scoreFailureCode(status, body);
  return {
    kind: "failed",
    status,
    code,
    message: scoreFailureMessage(code),
    retryable: isRetryableScoreFailure(status, code),
  };
}
