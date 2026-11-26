import { createHmac } from "node:crypto";
import { decodeWebhookSecret } from "./decode-webhook-secret";

export interface SignWebhookInput {
  secret: string;
  webhookId: string;
  /** Unix seconds. */
  timestamp: number;
  /** The exact raw JSON body that is sent. */
  body: string;
}

// Standard Webhooks signature: "v1," + base64 HMAC-SHA256 of "<id>.<timestamp>.<raw body>", keyed by the secret's bytes.
export function signWebhook(input: SignWebhookInput): string {
  const key = decodeWebhookSecret(input.secret);
  const digest = createHmac("sha256", key)
    .update(input.webhookId + "." + String(input.timestamp) + "." + input.body, "utf8")
    .digest("base64");
  return "v1," + digest;
}
