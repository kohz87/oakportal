import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { requirePermission } from "@/lib/permissions/require-permission";
import { addMonthsToDayKey } from "../schedule/add-months";
import { classifyOutsideWork, type OutsideAction } from "./classify-outside-work";

export type OutsideEngagementRow = {
  companyId: string;
  companyName: string;
  documents: number;
  tasks: number;
  action: OutsideAction;
};

// Companies with generated documents or completed tasks in the last twelve months that no active fee covers.
// Returns them with the suggested action. Covered companies are left out.
export async function listOutsideEngagement(ctx: Ctx, todayDayKey: string): Promise<OutsideEngagementRow[]> {
  await requirePermission(ctx, "billing", "read");
  const db = getScopedDb(ctx);
  const since = dayKeyToDbDate(addMonthsToDayKey(todayDayKey, -12));
  const [documents, tasks] = await Promise.all([
    db.generatedDocument.findMany({
      where: { deletedAt: null, companyId: { not: null }, createdAt: { gte: since } },
      select: { companyId: true },
    }),
    db.task.findMany({
      where: { status: "COMPLETED", deletedAt: null, companyId: { not: null }, updatedAt: { gte: since } },
      select: { companyId: true },
    }),
  ]);
  const tally = new Map<string, { documents: number; tasks: number }>();
  const bump = (companyId: string | null, key: "documents" | "tasks") => {
    if (!companyId) return;
    const entry = tally.get(companyId) ?? { documents: 0, tasks: 0 };
    entry[key] += 1;
    tally.set(companyId, entry);
  };
  documents.forEach((row) => bump(row.companyId, "documents"));
  tasks.forEach((row) => bump(row.companyId, "tasks"));
  if (tally.size === 0) return [];
  const companyIds = [...tally.keys()];
  const [companies, services] = await Promise.all([
    db.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
    db.clientService.findMany({ where: { companyId: { in: companyIds }, deletedAt: null }, select: { id: true, companyId: true, status: true } }),
  ]);
  const activeLines = services.length === 0 ? [] : await db.clientServiceFeeLine.findMany({
    where: { clientServiceId: { in: services.map((service) => service.id) }, isActive: true, deletedAt: null },
    select: { clientServiceId: true },
  });
  const linedServiceIds = new Set(activeLines.map((line) => line.clientServiceId));
  const rows: OutsideEngagementRow[] = [];
  for (const company of companies) {
    const mine = services.filter((service) => service.companyId === company.id);
    const action = classifyOutsideWork({
      hasActiveService: mine.some((service) => service.status === "ACTIVE"),
      hasActiveFeeLine: mine.some((service) => service.status === "ACTIVE" && linedServiceIds.has(service.id)),
    });
    if (!action) continue;
    const count = tally.get(company.id)!;
    rows.push({ companyId: company.id, companyName: company.name, documents: count.documents, tasks: count.tasks, action });
  }
  return rows.sort((a, b) => a.companyName.localeCompare(b.companyName));
}
