import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { recipientRefSchema } from "./schemas";
import { resendToRecipient } from "./resend-to-recipient";
import { signersAhead } from "./signers-ahead";

// What happened when staff asked for one signer's link to be delivered. Measured, never inferred: the link hash is read before and
// after, so "the old link no longer works" is true only when the stored hash changed. The link itself is never in this value.
export type SignerLinkDelivery = {
  kind: "emailed" | "maybe_sent" | "failed" | "share" | "not_waiting";
  recipientId: string;
  name: string;
  email: string | null;
  byEmail: boolean; // envelope is EMAIL and the signer has an address
  mailOff?: boolean; // share and not_waiting: the transport is the local outbox, so no email leaves this computer
  nobodyAhead?: boolean; // not_waiting only: no one signs before them, so it is not a matter of their turn
  reason?: string; // failed only: a ConflictError's message
  newLink: boolean;
  oldLinkDead: boolean;
  oldLinkWorks: boolean; // there was a hash and it is the same now
};

// Sends one waiting signer their link: by email when the envelope is EMAIL, otherwise the link is handed to staff to copy. Writes
// nothing itself: resendToRecipient, when it is called, writes the audit and the event.
export async function deliverSignerLink(ctx: Ctx, input: unknown): Promise<SignerLinkDelivery> {
  const data = parseOrThrow(recipientRefSchema, input);
  personUserId(ctx, "resend signing links");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can resend links.");
  assertNotLapsed(envelope);
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
    select: { name: true, email: true, type: true, status: true, signingOrder: true, signingGroup: true, accessTokenEncrypted: true, accessTokenHash: true },
  });
  if (!recipient) throw new NotFoundError("Signer not found.");
  if (recipient.type !== "SIGNER") throw new ConflictError("Only signers get signing links.");
  if (recipient.status === "SIGNED" || recipient.status === "DECLINED") throw new ConflictError("This signer has already responded.");
  const byEmail = envelope.deliveryMethod === "EMAIL" && recipient.email !== null;
  const beforeHash = recipient.accessTokenHash;

  let kind: SignerLinkDelivery["kind"];
  let mailOff = false;
  let reason: string | undefined;
  let nobodyAhead = false;
  if (recipient.status === "QUEUED") {
    kind = "not_waiting";
    const others = await scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, removedAt: null },
      select: { id: true, type: true, status: true, signingOrder: true, signingGroup: true },
    });
    nobodyAhead = signersAhead({ ...recipient, id: data.recipientId }, others, envelope.signingOrder).length === 0;
    // Must not throw: after an email fix that would report a saved address as a failure.
    if (byEmail) mailOff = (await resolveMailTransport(ctx).catch(() => null))?.kind === "outbox";
  } else if (!byEmail && recipient.accessTokenEncrypted) {
    kind = "share";
  } else {
    try {
      const transport = byEmail ? await resolveMailTransport(ctx) : null;
      // The local outbox delivers nothing. With a link already stored there is nothing to make, so the resend is not called: it would
      // record the link as emailed in the trail, the audit and the hour's wait.
      const mailStaysHere = transport?.kind === "outbox";
      if (mailStaysHere && recipient.accessTokenEncrypted) {
        kind = "share";
        mailOff = true;
      } else {
        const resent = await resendToRecipient(ctx, { envelopeId: envelope.id, recipientId: data.recipientId });
        if (resent.mailOff) {
          kind = "share";
          mailOff = true;
        } else if (!resent.emailed) {
          kind = "share";
        } else {
          kind = resent.maybeSent ? "maybe_sent" : "emailed";
        }
      }
    } catch (err) {
      kind = "failed";
      if (err instanceof ConflictError) {
        reason = err.message;
      } else {
        logUnexpectedError("Could not send a signing link", err);
      }
    }
  }

  const after = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: envelope.id },
    select: { accessTokenHash: true },
  });
  const afterHash = after?.accessTokenHash ?? null;
  return {
    kind,
    recipientId: data.recipientId,
    name: recipient.name,
    email: recipient.email,
    byEmail,
    ...(mailOff ? { mailOff: true } : {}),
    ...(nobodyAhead ? { nobodyAhead: true } : {}),
    ...(reason !== undefined ? { reason } : {}),
    newLink: afterHash !== beforeHash,
    oldLinkDead: beforeHash !== null && afterHash !== beforeHash,
    oldLinkWorks: beforeHash !== null && afterHash === beforeHash,
  };
}
