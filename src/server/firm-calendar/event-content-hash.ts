import { createHash } from "node:crypto";
import { EVENT_FORMAT_VERSION } from "./calendar-constants";
import type { EventPayload } from "./calendar-types";

// A 64-character hash of what would be sent: it changes when the subject, the text or the day changes, or when the format version does.
export function eventContentHash(payload: EventPayload): string {
  return createHash("sha256").update(JSON.stringify([EVENT_FORMAT_VERSION, payload])).digest("hex");
}
