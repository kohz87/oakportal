import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACCESS_CODE_MAX_ATTEMPTS } from "./public/access-code";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { SIGNED_SIGNER_STATUSES } from "./public/signed-signer-statuses";
import { recipientRefSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Lifts the access-code lock on a signer who typed the code wrong too many times. The tries start again, any old code and open
// sessions are dropped, and the signer can ask for a new code on the link they already have (also one who has signed and wants
// the files). Staff with esigning:update only.
export async function unlockRecipient(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(recipientRefSchema, input);
  personUserId(ctx, "unlock signers");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  // A signer who has signed needs a code to reach their files, so they can be unlocked after completion too.
  assertEnvelopeState(envelope, SIGNED_SIGNER_STATUSES, "Only a sent, in-progress or completed envelope can have a signer unlocked.");
  assertNotLapsed(envelope);
  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    const recipient = await tx.esigningEnvelopeRecipient.findFirst({
      where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
      select: { id: true, name: true, status: true, accessCodeAttempts: true },
    });
    if (!recipient) throw new NotFoundError("Signer not found.");
    if (recipient.status !== "SIGNED") assertEnvelopeState(envelope, LIVE_STATUSES, "A completed envelope has nothing left for this signer to sign.");
    if (recipient.status === "DECLINED") {
      throw new ConflictError("This signer has already responded, so there is nothing to unlock.");
    }
    if (recipient.accessCodeAttempts < ACCESS_CODE_MAX_ATTEMPTS) throw new ConflictError("This signer is not locked out.");
    // Conditional, so a double click (or a second staff member) unlocks once and writes one audit row.
    const unlocked = await tx.esigningEnvelopeRecipient.updateMany({
      where: { id: recipient.id, workspaceId: ctx.workspaceId, accessCodeAttempts: { gte: ACCESS_CODE_MAX_ATTEMPTS } },
      data: { accessCodeHash: null, accessCodeExpiresAt: null, accessCodeAttempts: 0, sessionVersion: { increment: 1 } },
    });
    if (unlocked.count !== 1) throw new ConflictError("This signer is not locked out.");
    await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", recipientId: recipient.id, metadata: { change: "unlocked" } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SIGNER_UNLOCKED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Signer unlocked: " + recipient.name + " (too many wrong access codes)",
    });
  });
  return { ok: true };
}
