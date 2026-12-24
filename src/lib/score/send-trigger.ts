import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";
import { ValidationError } from "@/lib/errors";
import { signedScoreCall, type ScoreHttpResult } from "./signed-score-call";

export const SCORE_CALL_TIMEOUT_MS = 10_000;
export const SCORE_BODY_LIMIT_BYTES = 256 * 1024;

export interface SendTriggerInput {
  /** The trigger URL an Admin saved (https, or http on this machine). */
  triggerUrl: string;
  /** The decrypted Score secret ("whsec_..."). */
  secret: string;
  /** The exact raw JSON body. */
  body: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  webhookId?: string;
  /** Unix seconds; defaults to now. */
  timestamp?: number;
}

// POSTs one signed trigger call to Score (see signedScoreCall for the address rule, the signature and the limits).
export async function sendTrigger({ triggerUrl, body, timeoutMs, ...rest }: SendTriggerInput): Promise<ScoreHttpResult> {
  if (!isHttpsOrLoopback(triggerUrl)) {
    throw new ValidationError("The Score trigger address must use https, or http on this machine.");
  }
  if (Buffer.byteLength(body, "utf8") > SCORE_BODY_LIMIT_BYTES) {
    throw new ValidationError("The content for Score is too large to send.");
  }
  return signedScoreCall({ ...rest, url: triggerUrl, method: "POST", signedText: body, timeoutMs: timeoutMs ?? SCORE_CALL_TIMEOUT_MS });
}
