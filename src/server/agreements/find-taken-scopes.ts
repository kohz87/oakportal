import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { SCOPE_RETURNED } from "@/lib/audit/scope-returned";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { takenScopesIn, type TakenScope } from "./taken-scopes-in";

// The services of an agreement that still have the wording "Use this wording" put on them, by item, with the copy from before, which the audit keeps (nothing deletes an audit entry, and a
// backup holds them). takenScopesIn says which of them may go back.
export async function findTakenScopes(ctx: Ctx, agreement: { id: string; status: string }, items: readonly { id: string; sowPartialId: string; partialVersion: number }[]): Promise<Map<string, TakenScope>> {
  const entries = await getScopedDb(ctx).auditLog.findMany({
    where: { resource: "billing", resourceId: agreement.id, action: { in: [SCOPE_CHANGED, SCOPE_RETURNED] } },
    orderBy: { at: "asc" },
    select: { action: true, at: true, before: true, after: true },
  });
  return takenScopesIn(agreement.status, entries, items);
}
