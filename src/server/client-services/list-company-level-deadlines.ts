import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineTiming } from "@/server/deadlines/deadline-timing";
import { idInput } from "@/server/deadlines/schemas";
import { z } from "zod";
import { findCompanyLevelOccurrences } from "./find-company-level-occurrences";

const schema = z.object({ serviceId: idInput, limit: z.number().int().min(1).max(20).default(5) });

export type CompanyLevelDeadline = { id: string; milestoneKey: string; ruleName: string | null; dueDay: string; status: string; timing: string | null; unlinked: true };

// The service drawer's fallback when no deadline is linked to the service: the client's open deadlines that no service owns or delivers,
// for a rule this service runs with the rule switched on, earliest first. Matched by rule id, the same way as the Services table's
// next deadline. Empty for an ended or removed service.
export async function listCompanyLevelDeadlines(ctx: Ctx, input: unknown): Promise<CompanyLevelDeadline[]> {
  const { serviceId, limit } = parseOrThrow(schema, input);
  await requirePermission(ctx, "deadlines", "read");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: serviceId, deletedAt: null, status: { in: ["ACTIVE", "PAUSED"] } }, select: { companyId: true } });
  if (!service) return [];
  const rules = await scoped.clientServiceDeadlineRule.findMany({ where: { clientServiceId: serviceId, enabled: true }, select: { ruleId: true } });
  const today = storedDayKey(sgToday());
  const rows = await findCompanyLevelOccurrences(scoped, [service.companyId], rules.map((rule) => rule.ruleId));
  const named = await scoped.deadlineRule.findMany({ where: { id: { in: [...new Set(rows.slice(0, limit).map((row) => row.ruleId))] } }, select: { id: true, name: true } });
  const ruleNames = new Map(named.map((rule) => [rule.id, rule.name]));
  return rows.slice(0, limit).map((row) => {
    const dueDay = storedDayKey(row.operativeDueDate);
    return { id: row.id, milestoneKey: row.milestoneKey, ruleName: ruleNames.get(row.ruleId) ?? null, dueDay, status: row.status, timing: deadlineTiming(row.status, dueDay, today), unlinked: true as const };
  });
}
