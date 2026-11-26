import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ownUserId } from "./own-user-id";
import { readSpecimenImage } from "./read-specimen-image";

// The signed-in person's saved signature and initials as data URLs (null when not saved).
export async function getSignatureSpecimen(ctx: Ctx) {
  const userId = ownUserId(ctx);
  const row = await getScopedDb(ctx).signatureSpecimen.findFirst({ where: { userId } });
  const [signature, initials] = await Promise.all([
    readSpecimenImage(ctx, row?.signatureFileId ?? null),
    readSpecimenImage(ctx, row?.initialsFileId ?? null),
  ]);
  return { signature, initials, updatedAt: row?.updatedAt ?? null };
}
