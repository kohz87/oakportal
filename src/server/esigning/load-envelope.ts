import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The live envelope in the active workspace. Soft-deleted or foreign envelopes are not found.
export async function loadEnvelope(ctx: Ctx, envelopeId: string) {
  const envelope = await getScopedDb(ctx).esigningEnvelope.findFirst({
    where: { id: envelopeId, deletedAt: null },
  });
  if (!envelope) throw new NotFoundError("Envelope not found.");
  return envelope;
}
