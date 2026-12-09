import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";

// A SharePoint file can be in an envelope once (there is no unique index on the item, so it is checked here).
export async function assertNotAlreadyPicked(ctx: Ctx, envelopeId: string, itemId: string): Promise<void> {
  const found = await getScopedDb(ctx).esigningEnvelopeDocument.findFirst({ where: { envelopeId, sharePointItemId: itemId }, select: { id: true } });
  if (found) throw new ConflictError("This document is already in the envelope.");
}
