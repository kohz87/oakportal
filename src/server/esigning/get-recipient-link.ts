import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildSigningLink } from "./build-signing-link";
import { signingBaseUrl } from "./signing-base-url";
import { loadEnvelope } from "./load-envelope";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { personUserId } from "./person-user-id";
import { recipientRefSchema } from "./schemas";

// The signing link of one signer, decrypted so staff can copy it. The link lets its holder sign, so it needs a person
// with update access, not read access. Every time it is shown is audited: whether it was then copied or sent is not known here.
export async function getRecipientLink(ctx: Ctx, input: unknown): Promise<{ url: string }> {
  const data = parseOrThrow(recipientRefSchema, input);
  personUserId(ctx, "copy signing links");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope has live signing links.");
  assertNotLapsed(envelope);
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
    select: { name: true, type: true, status: true, accessTokenEncrypted: true },
  });
  if (!recipient) throw new NotFoundError("Signer not found.");
  if (recipient.type !== "SIGNER") throw new ConflictError("Only signers have signing links.");
  if (recipient.status === "SIGNED" || recipient.status === "DECLINED") {
    throw new ConflictError("This signer has already responded.");
  }
  if (!recipient.accessTokenEncrypted) throw new ConflictError("This signer has no active link yet.");
  const url = buildSigningLink(signingBaseUrl(), decryptText(recipient.accessTokenEncrypted));
  await scoped.$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ESIGNING_LINK_COPIED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Showed the signing link for " + recipient.name + " to staff",
    });
  });
  return { url };
}
