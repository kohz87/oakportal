import { createHash } from "node:crypto";

export interface WebhookIdParts {
  kind: string;
  resourceId: string | null;
  userId: string | null;
  /** Anything else that makes two calls different (the question of an Ask Score call). */
  detail?: string;
}

// A webhook-id that repeats for the same person, trigger and record within one minute, so a double click is one call that
// Score can drop as a repeat. It is a hash, so it carries nothing readable.
export function deriveWebhookId(parts: WebhookIdParts, nowMs: number = Date.now()): string {
  const minute = Math.floor(nowMs / 60_000);
  const text = [parts.kind, parts.resourceId ?? "", parts.userId ?? "", parts.detail ?? "", String(minute)].join("|");
  return "msg_" + createHash("sha256").update(text).digest("hex").slice(0, 32);
}
