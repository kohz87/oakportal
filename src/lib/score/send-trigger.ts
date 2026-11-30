import { randomUUID } from "node:crypto";
import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";
import { ValidationError } from "@/lib/errors";
import { assertScoreHost } from "./assert-score-host";
import { isScoreTlsError } from "./is-score-tls-error";
import { ScoreCaError } from "./score-ca-error";
import { createPinnedFetch, PINNED_RESPONSE_LIMIT_BYTES } from "./create-pinned-fetch";
import { readCappedText } from "./read-capped-text";
import { signWebhook } from "./sign-webhook";

export const SCORE_CALL_TIMEOUT_MS = 10_000;
export const SCORE_BODY_LIMIT_BYTES = 256 * 1024;

export type ScoreHttpResult =
  | { ok: true; status: number; bodyText: string }
  | { ok: false; reason: "blocked" | "timeout" | "unreachable"; message: string };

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

// POSTs one signed trigger call to Score, to the vetted address. Redirects are not followed; only the first 64 KB of the answer is read. Network failures come back as results, not throws.
export async function sendTrigger(input: SendTriggerInput): Promise<ScoreHttpResult> {
  if (!isHttpsOrLoopback(input.triggerUrl)) {
    throw new ValidationError("The Score trigger address must use https, or http on this machine.");
  }
  if (Buffer.byteLength(input.body, "utf8") > SCORE_BODY_LIMIT_BYTES) {
    throw new ValidationError("The content for Score is too large to send.");
  }
  const url = new URL(input.triggerUrl);
  let address: string;
  try {
    address = await assertScoreHost(url);
  } catch (err) {
    return { ok: false, reason: "blocked", message: err instanceof Error ? err.message : "Score address refused." };
  }
  const webhookId = input.webhookId ?? randomUUID();
  const timestamp = input.timestamp ?? Math.floor(Date.now() / 1000);
  let signature: string;
  try {
    signature = signWebhook({ secret: input.secret, webhookId, timestamp, body: input.body });
  } catch {
    return { ok: false, reason: "blocked", message: "The saved Score secret is malformed. Enter it again in Setup." };
  }
  // The call connects to the address that was just vetted, never to a second DNS answer.
  const fetchFn = input.fetchImpl ?? createPinnedFetch(address);
  try {
    const response = await fetchFn(url.toString(), {
      method: "POST",
      redirect: "manual",
      headers: {
        "content-type": "application/json",
        "webhook-id": webhookId,
        "webhook-timestamp": String(timestamp),
        "webhook-signature": signature,
      },
      body: input.body,
      signal: AbortSignal.timeout(input.timeoutMs ?? SCORE_CALL_TIMEOUT_MS),
    });
    return { ok: true, status: response.status, bodyText: await readCappedText(response, PINNED_RESPONSE_LIMIT_BYTES) };
  } catch (err) {
    if (err instanceof ScoreCaError) return { ok: false, reason: "blocked", message: err.message };
    if (isScoreTlsError(err)) {
      return { ok: false, reason: "blocked", message: "Score's certificate was not trusted. Check SCORE_CA_FILE." };
    }
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return timedOut
      ? { ok: false, reason: "timeout", message: "Score did not answer in time." }
      : { ok: false, reason: "unreachable", message: "Score could not be reached. Check that it is running." };
  }
}
