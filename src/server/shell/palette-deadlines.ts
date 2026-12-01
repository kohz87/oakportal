import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assembleDeadlineRows } from "@/server/deadlines/assemble-deadline-rows";
import { buildDeadlineWhere } from "@/server/deadlines/build-deadline-where";

// Up to `limit` open deadlines whose rule name ("Annual return (AR)") contains the text, earliest due first, with the company and
// the due day for the second line. Needs deadlines:read and stays inside the workspace (companies that were removed are left out).
export async function paletteDeadlines(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "deadlines", "read");
  const scoped = getScopedDb(ctx);
  const rules = await scoped.deadlineRule.findMany({ where: { name: { contains: escapeLike(search), mode: "insensitive" } }, select: { id: true } });
  if (rules.length === 0) return [];
  const found = await scoped.deadlineOccurrence.findMany({
    where: { AND: [buildDeadlineWhere({ status: ["OPEN"] }), { cycle: { ruleId: { in: rules.map((rule) => rule.id) } } }] },
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    take: limit,
  });
  const rows = await assembleDeadlineRows(ctx, scoped, found, storedDayKey(sgToday()));
  return rows.map((row) => ({ id: row.id, ruleName: row.ruleName ?? "Deadline", companyName: row.companyName, dueDay: row.dueDay }));
}
