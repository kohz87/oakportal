import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { discardDraftFiles } from "./public/discard-draft-files";
import { takeDrafts } from "./public/take-drafts";
import { takeSigningLock } from "./public/take-signing-lock";
import { voidEnvelopeSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Voids a sent or in-progress envelope. No link can be used to sign or read documents any more; signatures already given
// stay in the trail. A signer who had already signed keeps their link, so it can say their signature was recorded and the
// document was cancelled; every other link stops working at once.
export async function voidEnvelope(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(voidEnvelopeSchema, input);
  personUserId(ctx, "void envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can be voided.");
  const scoped = getScopedDb(ctx);
  const draftFileIds = await scoped.$transaction(async (tx) => {
    await takeSigningLock(tx, envelope.id);
    const claimed = await tx.esigningEnvelope.updateMany({
      where: { id: envelope.id, status: { in: LIVE_STATUSES } },
      data: { status: "VOIDED", voidedAt: new Date(), voidReason: data.reason },
    });
    if (claimed.count !== 1) throw new ConflictError("This envelope changed while it was being voided. Reload and try again.");
    await tx.esigningEnvelopeRecipient.updateMany({
      where: { envelopeId: envelope.id },
      data: { accessTokenEncrypted: null, sessionVersion: { increment: 1 } },
    });
    await tx.esigningEnvelopeRecipient.updateMany({
      where: { envelopeId: envelope.id, status: { not: "SIGNED" } },
      data: { accessTokenHash: null },
    });
    await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "VOIDED", metadata: { reason: data.reason } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_ENVELOPE_VOIDED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Voided " + envelope.title,
    });
    // Saved progress of those who had not signed is not kept.
    return takeDrafts(tx, { envelopeId: envelope.id });
  });
  await discardDraftFiles(ctx, draftFileIds);
  return { ok: true };
}
