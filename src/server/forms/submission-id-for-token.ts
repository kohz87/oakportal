import { createHash } from "node:crypto";

// The submission id a one-time submit token stands for. The same token always gives the same id, so a second post of
// the same page (a double tap) runs into the first submission's row instead of creating another response.
export function submissionIdForToken(workspaceId: string, formId: string, token: string): string {
  return "c" + createHash("sha256").update(workspaceId + ":" + formId + ":" + token).digest("hex").slice(0, 32);
}
