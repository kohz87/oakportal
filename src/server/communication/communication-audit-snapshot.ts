import { createHash } from "node:crypto";

// What the audit history keeps about a logged communication: who logged it and when, the channel, direction and subject, and the
// length and a fingerprint of the notes, never the notes themselves (they can hold client details).
export function communicationAuditSnapshot(row: {
  companyId: string;
  channel: string;
  direction: string;
  subject: string | null;
  body: string;
  fromUserId: string | null;
  createdAt: Date;
  sentAt: Date | null;
}) {
  return {
    companyId: row.companyId,
    channel: row.channel,
    direction: row.direction,
    subject: row.subject,
    sentAt: row.sentAt?.toISOString() ?? null,
    loggedBy: row.fromUserId,
    loggedAt: row.createdAt.toISOString(),
    bodyLength: row.body.length,
    bodyHash: createHash("sha256").update(row.body).digest("hex"),
  };
}
