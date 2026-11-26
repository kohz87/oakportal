import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export const RECENT_COMPANY_LIMIT = 8;

// The sidebar picker's companies: the eight most recently updated live companies, plus the company picked earlier
// when it is not among them. A picked id that no longer exists in this workspace comes back as not found.
export async function listRecentCompanies(ctx: Ctx, selectedId: string | null) {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const recent = await scoped.company.findMany({
    where: { deletedAt: null },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: RECENT_COMPANY_LIMIT,
    select: { id: true, name: true },
  });
  const picked = selectedId && !recent.some((row) => row.id === selectedId)
    ? await scoped.company.findFirst({ where: { id: selectedId, deletedAt: null }, select: { id: true, name: true } })
    : null;
  const companies = picked ? [picked, ...recent] : recent;
  const currentId = selectedId && companies.some((row) => row.id === selectedId) ? selectedId : null;
  return { companies, currentId };
}
