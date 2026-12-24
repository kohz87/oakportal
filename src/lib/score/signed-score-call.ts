import { randomUUID } from "node:crypto";
import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";
import { ValidationError } from "@/lib/errors";
import { assertScoreHost } from "./assert-score-host";
import { isScoreTlsError } from "./is-score-tls-error";
import { ScoreCaError } from "./score-ca-error";
import { createPinnedFetch, PINNED_RESPONSE_LIMIT_BYTES } from "./create-pinned-fetch";
import { readCappedText } from "./read-capped-text";
import { signWebhook } from "./sign-webhook";

export type ScoreHttpResult =
  | { ok: true; status: number; bodyText: string }
  | { ok: false; reason: "blocked" | "timeout" | "unreachable"; message: string };

export interface SignedScoreCallInput {
  /** The address to call (https, or http on this machine). */
  url: string;
  /** The decrypted Score secret ("whsec_..."). */
  secret: string;
  method: "GET" | "POST";
  /** What the signature covers after the id and the time: the exact raw body of a POST, or the request line of a GET. */
  signedText: string;
  timeoutMs: number;
  /** The moment (as Date.now) by which it has to be over, the address lookup included: after it nothing is sent. */
  until?: number;
  fetchImpl?: typeof fetch;
  webhookId?: string;
  /** Unix seconds; defaults to now. */
  timestamp?: number;
}

// The one way Oakportal calls Score: the host is vetted, the call is signed and goes to the vetted address. Redirects are not followed;
// only the first 64 KB of the answer is read. Network failures come back as results, not throws.
export async function signedScoreCall(input: SignedScoreCallInput): Promise<ScoreHttpResult> {
  if (!isHttpsOrLoopback(input.url)) {
    throw new ValidationError("The Score trigger address must use https, or http on this machine.");
  }
  const url = new URL(input.url);
  let address: string;
  try {
    address = await assertScoreHost(url);
  } catch (err) {
    return { ok: false, reason: "blocked", message: err instanceof Error ? err.message : "Score address refused." };
  }
  // The lookup has no time limit of its own.
  const timeoutMs = input.until === undefined ? input.timeoutMs : Math.min(input.timeoutMs, input.until - Date.now());
  if (timeoutMs <= 0) return { ok: false, reason: "timeout", message: "Score did not answer in time." };
  const webhookId = input.webhookId ?? randomUUID();
  const timestamp = input.timestamp ?? Math.floor(Date.now() / 1000);
  let signature: string;
  try {
    signature = signWebhook({ secret: input.secret, webhookId, timestamp, body: input.signedText });
  } catch {
    return { ok: false, reason: "blocked", message: "The saved Score secret is malformed. Enter it again in Setup." };
  }
  // The call connects to the address that was just vetted, never to a second DNS answer.
  const fetchFn = input.fetchImpl ?? createPinnedFetch(address);
  try {
    const response = await fetchFn(url.toString(), {
      method: input.method,
      redirect: "manual",
      headers: {
        ...(input.method === "POST" ? { "content-type": "application/json" } : {}),
        "webhook-id": webhookId,
        "webhook-timestamp": String(timestamp),
        "webhook-signature": signature,
      },
      ...(input.method === "POST" ? { body: input.signedText } : {}),
      signal: AbortSignal.timeout(timeoutMs),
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
