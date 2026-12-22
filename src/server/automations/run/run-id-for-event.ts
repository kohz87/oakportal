import { createHash } from "node:crypto";
import { idForEffect } from "./id-for-effect";

// The run id for one event and one automation. Deterministic, so a repeated match cannot make a second run (with the unique pair too).
export function runIdForEvent(workspaceId: string, eventId: string, automationId: string): string {
  return idForEffect(createHash("sha256").update(workspaceId + ":" + eventId + ":" + automationId).digest("hex"), "run");
}
