import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { activateRecipient } from "./activate-recipient";
import { buildSigningLink } from "./build-signing-link";
import { signingBaseUrl } from "./signing-base-url";
import { assertEnvelopeState } from "./assert-envelope-state";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { recipientRefSchema } from "./schemas";
import { sendSigningEmail } from "./send-signing-email";

// Sends a signer a new link (the old one stops working). Only a signer who is waiting to sign can get one.
// A resend also unlocks the signer's access code. The new link is returned for staff to copy; with email delivery the signer is also emailed.
export async function resendToRecipient(
  ctx: Ctx,
  input: unknown,
): Promise<{ url: string; emailed: boolean }> {
  const data = parseOrThrow(recipientRefSchema, input);
  personUserId(ctx, "resend signing links");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can resend links.");
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
    select: { id: true, name: true, email: true, type: true, status: true },
  });
  if (!recipient) throw new NotFoundError("Signer not found.");
  if (recipient.type !== "SIGNER") throw new ConflictError("Only signers get signing links.");
  if (recipient.status !== "NOTIFIED" && recipient.status !== "VIEWED") {
    throw new ConflictError("This signer is not waiting to sign, so no new link is needed.");
  }
  const token = await scoped.$transaction(async (tx) => {
    // Minting bumps the session version. A resend also lifts any access-code lock and drops a pending code.
    const minted = await activateRecipient(tx, ctx, envelope.id, recipient);
    await tx.esigningEnvelopeRecipient.update({
      where: { id: recipient.id },
      data: { accessCodeAttempts: 0, accessCodeHash: null, accessCodeExpiresAt: null },
    });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_LINK_RESENT",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Sent a new signing link to " + recipient.name,
    });
    return minted;
  });
  const emailed = envelope.deliveryMethod === "EMAIL" && recipient.email !== null;
  if (emailed && recipient.email) {
    await sendSigningEmail(ctx, envelope, { name: recipient.name, email: recipient.email }, buildSigningLink(base, token));
  }
  return { url: buildSigningLink(base, token), emailed };
}
