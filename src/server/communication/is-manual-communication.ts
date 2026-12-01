import { MANUAL_CHANNELS } from "./schemas";

// A call, meeting or note someone logged by hand. Emails (from a mailbox or sent by the app), portal messages and texts are
// records of what was sent or received and are not editable.
export function isManualCommunication(row: { channel: string; externalMessageId: string | null }): boolean {
  return row.externalMessageId === null && (MANUAL_CHANNELS as readonly string[]).includes(row.channel);
}
