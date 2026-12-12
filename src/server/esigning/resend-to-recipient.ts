import { decryptText } from "@/lib/crypto/decrypt-text";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { activateRecipient } from "./activate-recipient";
import { buildSigningLink } from "./build-signing-link";
import { claimReminderSlot } from "./claim-reminder-slot";
import { loadSigningMailKinds } from "./load-signing-mail-kinds";
import { signingBaseUrl } from "./signing-base-url";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { recordMailProblem } from "./record-mail-problem";
import { recipientRefSchema } from "./schemas";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendSigningEmail } from "./send-signing-email";
import { withSendGuard } from "./with-send-guard";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Sends one waiting signer their signing link again, at most once an hour per signer (a reminder to that signer counts too). The
// signer's existing link is kept while it is still valid; a link is minted only for a signer who has none. A resend never lifts
// an access-code lock. The email is a reminder only when an earlier one is known to have reached this address; otherwise it is
// the invitation (or "your turn" for a later step), with staff's own subject and message. The link is returned for staff to copy; with email delivery the signer is also emailed, and the hour is
// used up only when that mail went out (or when the link was handed to staff). mailOff: email is not set up here, so the mail
// only reached the local outbox; nothing is recorded as sent.
export async function resendToRecipient(
  ctx: Ctx,
  input: unknown,
): Promise<{ url: string; emailed: boolean; maybeSent: boolean; mailOff?: boolean; invitation?: true }> {
  const data = parseOrThrow(recipientRefSchema, input);
  personUserId(ctx, "resend signing links");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can resend links.");
  assertNotLapsed(envelope);
  return withSendGuard("resend-signer:" + data.recipientId, async () => {
    const scoped = getScopedDb(ctx);
    // Short transaction: claim the signer's hour, find or mint the link. The mail goes out after it has committed.
    const prepared = await scoped.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"resend-signer:" + data.recipientId}))`;
        const recipient = await tx.esigningEnvelopeRecipient.findFirst({
          where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
          select: { id: true, name: true, email: true, type: true, status: true, accessTokenEncrypted: true },
        });
        if (!recipient) throw new NotFoundError("Signer not found.");
        if (recipient.type !== "SIGNER") throw new ConflictError("Only signers get signing links.");
        if (recipient.status !== "NOTIFIED" && recipient.status !== "VIEWED") {
          throw new ConflictError("This signer is not waiting to sign, so no new link is needed.");
        }
        const claim = await claimReminderSlot(tx, ctx.workspaceId, recipient.id, new Date());
        if (!claim.claimed) {
          if (!claim.nextAt) throw new ConflictError("This signer is not waiting to sign, so no new link is needed.");
          throw new ConflictError("This signer was already sent their link in the last hour. Try again after " + formatDateTimeSgt(claim.nextAt) + ".");
        }
        const token = recipient.accessTokenEncrypted ? decryptText(recipient.accessTokenEncrypted) : await activateRecipient(tx, ctx, envelope.id, recipient, "resend");
        const kind = (await loadSigningMailKinds(tx, envelope, [recipient.id])).get(recipient.id) ?? "reminder";
        return { recipient, link: buildSigningLink(base, token), slot: claim.slot, kind };
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
    const { recipient, link, slot, kind } = prepared;
    // What the mail really is, for the trail and the audit, when it is not a plain resend.
    const sentAs = kind === "reminder" ? {} : { sentAs: kind };
    let emailed = envelope.deliveryMethod === "EMAIL" && recipient.email !== null;
    let mailOff = false;
    let maybeSent = false;
    if (emailed && recipient.email) {
      try {
        const mail = await sendSigningEmail(ctx, kind, envelope, { name: recipient.name, email: recipient.email }, link);
        mailOff = mail.mode === "outbox";
      } catch (err) {
        // A send that may have gone out is recorded as sent, so the hour's wait applies and a retry does not mail the signer again.
        if (!isMailMaybeSent(err)) {
          await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: recipient.id, mail: "resend", slot, ...sentAs });
          throw err;
        }
        maybeSent = true;
      }
    }
    if (mailOff) {
      // The link was handed to staff, so the hour stays used; the trail says the email did not go out.
      emailed = false;
      await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: recipient.id, mail: "resend", mailOff: true, ...sentAs });
    }
    await scoped.$transaction(
      async (tx) => {
        // Its own event, so the trail shows the resend while the automatic reminder cap (REMINDER_SENT only) is unchanged. Written
        // only when a mail went out: the certificate must never say a link was sent when staff only copied it.
        if (emailed) await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "LINK_RESENT", recipientId: recipient.id, metadata: { emailed: true, ...(maybeSent ? { maybeSent: true } : {}), ...sentAs } });
        await writeAudit(tx, ctx, {
          action: "ESIGNING_LINK_RESENT",
          resource: "esigning",
          resourceId: envelope.id,
          summary:
            (!emailed
              ? "Gave staff the signing link again for "
              : kind === "reminder"
                ? maybeSent ? "The signing link may have been sent again (check Sent Items) to " : "Sent the signing link again to "
                : maybeSent ? "The invitation may have been sent (check Sent Items) to " : "Sent the invitation to ") +
            recipient.name + (mailOff ? "; no email was sent (email is not set up here)" : ""),
        });
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
    return { url: link, emailed, maybeSent, ...(mailOff ? { mailOff: true } : {}), ...(emailed && kind !== "reminder" ? { invitation: true as const } : {}) };
  });
}
