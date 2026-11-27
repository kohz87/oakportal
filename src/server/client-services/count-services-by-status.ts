import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type ServiceStatusCounts = { active: number; paused: number; ended: number };

// How many live services are Active, Paused and Ended, for the counts on the status tabs.
export async function countServicesByStatus(ctx: Ctx): Promise<ServiceStatusCounts> {
  await requirePermission(ctx, "services", "read");
  const rows = await getScopedDb(ctx).clientService.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } });
  const counts: ServiceStatusCounts = { active: 0, paused: 0, ended: 0 };
  for (const row of rows) {
    if (row.status === "ACTIVE") counts.active = row._count._all;
    else if (row.status === "PAUSED") counts.paused = row._count._all;
    else if (row.status === "ENDED") counts.ended = row._count._all;
  }
  return counts;
}
