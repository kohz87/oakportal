import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// Which of these filed reports this person can open: none without the right to see documents, and none that was deleted.
export async function listLiveReportIds(ctx: Ctx, documentIds: readonly (string | null)[]): Promise<Set<string>> {
  const ids = documentIds.flatMap((id) => id ?? []);
  if (ids.length === 0 || !(await hasPermission(ctx, "vault", "read"))) return new Set();
  const live = await getScopedDb(ctx).document.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true } });
  return new Set(live.map(({ id }) => id));
}
