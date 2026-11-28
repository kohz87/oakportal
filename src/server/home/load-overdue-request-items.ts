import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { dayKeyDifference } from "./day-key-difference";
import { emptySection } from "./empty-section";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { HomeClock } from "./home-clock";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { lateText } from "./late-text";

const OPEN_REQUEST_STATUSES = ["REQUEST_PENDING", "REQUEST_IN_PROGRESS", "REQUEST_WAITING_CLIENT"] as const;

// Sent document requests that are past their due date and have not expired. Only Start here uses them, so the count
// is the rows loaded (no separate count query).
export async function loadOverdueRequestItems(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "vault", "read"))) return emptySection();
  const where = {
    status: { in: [...OPEN_REQUEST_STATUSES] },
    cancelledAt: null,
    company: { deletedAt: null },
    ...(companyId ? { companyId } : {}),
    sentAt: { not: null },
    dueDate: { lt: clock.today },
    OR: [{ expiresAt: null }, { expiresAt: { gt: clock.now } }],
  };
  const scoped = getScopedDb(ctx);
  const rows = await scoped.clientRequest.findMany({
    where,
    orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    take: HOME_ROW_LIMIT,
    select: { id: true, title: true, companyId: true, dueDate: true },
  });
  const names = await loadCompanyNames(ctx, rows.map((row) => row.companyId));
  return {
    count: rows.length,
    items: rows.flatMap((row) => {
      if (row.dueDate === null) return [];
      const dayKey = storedDayKey(row.dueDate);
      const days = dayKeyDifference(dayKey, clock.todayKey);
      const companyName = names.get(row.companyId) ?? null;
      return [
        {
          id: "request-" + row.id,
          source: "overdue-request" as const,
          title: row.title,
          context: (companyName ?? "Client") + " · document request, was due " + formatDayKey(dayKey),
          href: "/companies/" + row.companyId,
          tone: "red" as const,
          companyId: row.companyId,
          companyName,
          dayKey,
          pill: "Start here · " + lateText(days),
          scoreDrafted: false,
        },
      ];
    }),
  };
}
