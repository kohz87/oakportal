import { createHash } from "node:crypto";

// The webhook id of one automation step's call to Score. It depends on the step's effect key and nothing else: no clock, no minute. A retry of the
// same step therefore sends the same id, and Score can drop the repeat (DECISIONS 9). The "automation" word keeps it apart from person calls,
// whose ids are bucketed by minute (deriveWebhookId).
export function automationWebhookId(effectKey: string): string {
  return "msg_" + createHash("sha256").update("automation" + effectKey).digest("hex").slice(0, 32);
}
