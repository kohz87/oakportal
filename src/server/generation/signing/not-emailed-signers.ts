import { mailProblemIds } from "@/app/(staff)/documents/esigning/[id]/_lib/mail-problem-ids";
import { notEmailedIds } from "@/app/(staff)/documents/esigning/[id]/_lib/not-emailed-ids";
import { unrecordedMailIds } from "@/app/(staff)/documents/esigning/[id]/_lib/unrecorded-mail-ids";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { eventChange } from "@/server/esigning/event-change";
import { eventMailOutcome } from "@/server/esigning/event-mail-outcome";

// The signers of an envelope that is out who have had no email as far as its trail tells, by the same rules as the envelope's page. mailOff: because email was not set up here.
// notRecorded: no email is recorded for them, because the server ended before it was.
export async function notEmailedSigners(ctx: Ctx, envelopeId: string): Promise<{ notMailed: string[]; notRecorded: string[]; mailOff: boolean }> {
  const db = getScopedDb(ctx);
  const [recipients, rows] = await Promise.all([
    db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, removedAt: null, type: "SIGNER", signedAt: null }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    db.esigningEnvelopeEvent.findMany({ where: { envelopeId }, select: { action: true, createdAt: true, recipientId: true, actorUserId: true, metadata: true }, orderBy: { createdAt: "asc" } }),
  ]);
  const events = rows.map(({ metadata, ...row }) => ({ ...row, change: eventChange(metadata), ...eventMailOutcome(metadata) }));
  const { failed, maybeSent } = mailProblemIds(events);
  const off = notEmailedIds(events);
  const unrecorded = unrecordedMailIds(events);
  const without = recipients.filter(({ id }) => failed.has(id) || maybeSent.has(id) || off.has(id));
  return { notMailed: without.map(({ name }) => name), notRecorded: recipients.filter(({ id }) => unrecorded.has(id)).map(({ name }) => name), mailOff: without.some(({ id }) => off.has(id)) };
}
