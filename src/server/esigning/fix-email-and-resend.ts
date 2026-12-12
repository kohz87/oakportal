import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deliverSignerLink, type SignerLinkDelivery } from "./deliver-signer-link";
import { fixRecipientEmail } from "./fix-recipient-email";
import { personUserId } from "./person-user-id";
import { fixRecipientEmailSchema } from "./schemas";

export type FixEmailResult = SignerLinkDelivery & { changed: boolean };

// Corrects a waiting signer's email, then delivers their link to the new address. The link hash is read before the change and
// again after the delivery, so the result says whether the old link still works. A failed delivery is a result, not a throw: the
// email is already saved and the caller must say so.
export async function fixEmailAndResend(ctx: Ctx, input: unknown): Promise<FixEmailResult> {
  const data = parseOrThrow(fixRecipientEmailSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const scoped = getScopedDb(ctx);
  const before = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: data.envelopeId, removedAt: null },
    select: { name: true, email: true, accessTokenHash: true },
  });
  // Throws (and changes nothing) when the signer is missing or the address is another signer's.
  await fixRecipientEmail(ctx, data);
  const changed = before?.email !== data.email;

  let delivery: Omit<SignerLinkDelivery, "newLink" | "oldLinkDead" | "oldLinkWorks">;
  try {
    delivery = await deliverSignerLink(ctx, { envelopeId: data.envelopeId, recipientId: data.recipientId });
  } catch (err) {
    logUnexpectedError("Could not send a signing link after an email fix", err);
    delivery = {
      kind: "failed",
      recipientId: data.recipientId,
      name: before?.name ?? "",
      email: data.email,
      byEmail: false,
    };
  }

  // Measured against the hash from before the address change: a link rotated by the fix is the old one, now dead.
  const beforeHash = before?.accessTokenHash ?? null;
  const after = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: data.envelopeId },
    select: { accessTokenHash: true },
  });
  const afterHash = after?.accessTokenHash ?? null;
  return {
    ...delivery,
    changed,
    newLink: afterHash !== beforeHash,
    oldLinkDead: beforeHash !== null && afterHash !== beforeHash,
    oldLinkWorks: beforeHash !== null && afterHash === beforeHash,
  };
}
