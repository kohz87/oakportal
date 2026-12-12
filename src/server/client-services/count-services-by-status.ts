import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { rosterSearchWhere } from "./roster-search-where";

export type ServiceStatusCounts = { active: number; paused: number; ended: number };

// How many live services (of live companies) are Active, Paused and Ended, for the counts on the status tabs. With a
// search text, a service family or a company, only the services they match are counted, so the tabs agree with the list.
export async function countServicesByStatus(ctx: Ctx, narrow: { q?: string; family?: string; companyId?: string } = {}): Promise<ServiceStatusCounts> {
  await requirePermission(ctx, "services", "read");
  const where = { deletedAt: null, company: { deletedAt: null }, ...rosterSearchWhere(narrow.q), ...(narrow.companyId ? { companyId: narrow.companyId } : {}), ...(narrow.family ? { familyName: narrow.family } : {}) };
  const rows = await getScopedDb(ctx).clientService.groupBy({ by: ["status"], where, _count: { _all: true } });
  const counts: ServiceStatusCounts = { active: 0, paused: 0, ended: 0 };
  for (const row of rows) {
    if (row.status === "ACTIVE") counts.active = row._count._all;
    else if (row.status === "PAUSED") counts.paused = row._count._all;
    else if (row.status === "ENDED") counts.ended = row._count._all;
  }
  return counts;
}
