import { createHash } from "node:crypto";

// The id of an Ask Score question, derived from its webhook-id (and the workspace, so two workspaces never share one).
// Score drops a repeat call by webhook-id and keeps the first body, so a retry that made a fresh id would send Score an id
// it never stored. Deriving it makes a same-minute retry carry the same recordId, and so the same row. Lowercase hex
// after a fixed prefix: it is a hash and carries nothing readable.
export function deriveQuestionId(workspaceId: string, webhookId: string): string {
  return "ask_" + createHash("sha256").update(workspaceId + "|" + webhookId).digest("hex").slice(0, 24);
}
