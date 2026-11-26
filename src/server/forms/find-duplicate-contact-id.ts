import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// True when another live contact in the workspace already holds this ID number (compared by its keyed hash).
export async function hasDuplicateContactIdNumber(ctx: Ctx, idNumberHash: string, exceptContactId: string | null): Promise<boolean> {
  const found = await getScopedDb(ctx).contact.findFirst({
    where: { idNumberHash, deletedAt: null, ...(exceptContactId ? { NOT: { id: exceptContactId } } : {}) },
    select: { id: true },
  });
  return found !== null;
}
