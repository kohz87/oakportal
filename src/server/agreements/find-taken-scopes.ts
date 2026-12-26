import { z } from "zod";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { SCOPE_RETURNED } from "@/lib/audit/scope-returned";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

const beforeSchema = z.object({ itemId: z.string(), sowPartialId: z.string(), partialVersion: z.number().int(), partialContentSnapshot: z.string(), partialPlaceholdersSnapshot: z.unknown() });
const afterSchema = z.object({ partialVersion: z.number().int(), agreementStatus: z.string() });

type Item = { id: string; sowPartialId: string; partialVersion: number };

// agreed: the copy the service had before. takenVersion, takenAt: the version of Setup it has now instead, and since when.
export type TakenScope = { agreed: Omit<z.infer<typeof beforeSchema>, "itemId">; takenVersion: number; takenAt: Date };

// The services of an agreement that still have the wording "Use this wording" put on them, by item, with the copy from before, which the audit keeps (nothing deletes an audit entry, and a
// backup holds them). Not one that was taken on the draft of an agreement in effect now: that wording is what the client agreed to.
export async function findTakenScopes(ctx: Ctx, agreement: { id: string; status: string }, items: readonly Item[]): Promise<Map<string, TakenScope>> {
  const found = new Map<string, TakenScope>();
  if (agreement.status !== "DRAFT" && agreement.status !== "EFFECTIVE") return found;
  const entries = await getScopedDb(ctx).auditLog.findMany({
    where: { resource: "billing", resourceId: agreement.id, action: { in: [SCOPE_CHANGED, SCOPE_RETURNED] } },
    orderBy: { at: "asc" },
    select: { action: true, at: true, before: true, after: true },
  });
  for (const entry of entries) {
    const before = beforeSchema.safeParse(entry.before).data;
    const after = afterSchema.safeParse(entry.after).data;
    if (!before || !after) continue;
    const { itemId, ...agreed } = before;
    const item = items.find((one) => one.id === itemId);
    // The last entry of a service decides; another service or version put there since is no longer what was taken.
    if (entry.action === SCOPE_CHANGED && after.agreementStatus === agreement.status && item?.sowPartialId === agreed.sowPartialId && item.partialVersion === after.partialVersion) found.set(itemId, { agreed, takenVersion: after.partialVersion, takenAt: entry.at });
    else found.delete(itemId);
  }
  return found;
}
