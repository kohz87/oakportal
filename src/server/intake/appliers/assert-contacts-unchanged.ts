import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";

export interface ContactSnapshot {
  id: string;
  updatedAt: string;
}

// Refuses when any contact in the snapshot was removed or changed after the proposal was made (updatedAt is the version).
export async function assertContactsUnchanged(ctx: Ctx, snapshot: readonly ContactSnapshot[]): Promise<void> {
  const rows = await getScopedDb(ctx).contact.findMany({
    where: { id: { in: snapshot.map((item) => item.id) }, deletedAt: null },
    select: { id: true, updatedAt: true },
  });
  const current = new Map(rows.map((row) => [row.id, row.updatedAt.toISOString()]));
  for (const item of snapshot) {
    if (current.get(item.id) !== item.updatedAt) {
      throw new ConflictError("A contact changed or was removed after the proposal was made. Propose the merge again.");
    }
  }
}
