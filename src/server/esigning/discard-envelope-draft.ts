import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";

// Throws a never-sent draft away: it leaves the list and can no longer be opened. An envelope that was ever sent is
// refused, because its history must stay. The row is soft-deleted and the removal is audited.
export async function discardEnvelopeDraft(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "discard envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const sentBefore = await scoped.esigningEnvelopeEvent.count({ where: { envelopeId: envelope.id, action: "SENT" } });
  if (sentBefore > 0) throw new ConflictError("This envelope was sent before, so it cannot be discarded.");
  await scoped.$transaction(async (tx) => {
    const claimed = await tx.esigningEnvelope.updateMany({
      where: { id: envelope.id, status: "DRAFT", deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (claimed.count !== 1) throw new ConflictError("This draft changed while it was being discarded. Reload and try again.");
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DRAFT_DISCARDED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Discarded draft " + envelope.title,
    });
  });
  return { ok: true };
}
