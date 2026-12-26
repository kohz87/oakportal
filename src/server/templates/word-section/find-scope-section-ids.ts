import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Which of these sections are the scope of work of a service or of an agreement: only details of the service are filled in there.
export async function findScopeSectionIds(ctx: Ctx, ids: readonly string[]): Promise<Set<string>> {
  const db = getScopedDb(ctx);
  const where = { sowPartialId: { in: [...ids] } };
  const used = await Promise.all([
    db.serviceVariant.findMany({ where, select: { sowPartialId: true }, distinct: ["sowPartialId"] }),
    db.serviceAgreementItem.findMany({ where, select: { sowPartialId: true }, distinct: ["sowPartialId"] }),
  ]);
  return new Set(used.flat().flatMap((row) => row.sowPartialId ?? []));
}
