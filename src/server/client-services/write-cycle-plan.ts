import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import type { CyclePlan } from "./build-cycle-plan";

export const BASE_GENERATION_KEY = "BASE";

export type WriteCyclePlanInput = {
  clientServiceId: string;
  companyId: string;
  calendarId: string | null;
  calendarRevision: number | null;
  plan: CyclePlan;
};

// Inserts the planned cycles and deadlines that do not exist yet. Existence is checked again inside the
// transaction, so a second run (or a race) adds nothing. Batched creates, one audit row.
export async function writeCyclePlan(ctx: Ctx, input: WriteCyclePlanInput) {
  const { clientServiceId, companyId, plan } = input;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const existingCycles = await tx.serviceCycle.findMany({
      where: { clientServiceId, origin: "RULE", generationKey: BASE_GENERATION_KEY },
      select: { id: true, ruleId: true, periodKey: true },
    });
    const cycleIdByKey = new Map<string, string>(existingCycles.map((c) => [c.ruleId + "|" + c.periodKey, c.id]));
    const cycleRows: Prisma.ServiceCycleCreateManyInput[] = [];
    for (const c of plan.cycles) {
      if (cycleIdByKey.has(c.cycleKey)) continue;
      const id = newId();
      cycleIdByKey.set(c.cycleKey, id);
      cycleRows.push({
        id,
        workspaceId: ctx.workspaceId,
        companyId,
        ownershipScope: "SERVICE",
        clientServiceId,
        ruleId: c.cycleKey.split("|")[0] ?? "",
        ruleVersionId: c.ruleVersionId,
        businessCalendarId: input.calendarId,
        businessCalendarRevision: input.calendarRevision,
        periodKey: c.periodKey,
        periodStart: c.periodStart,
        periodEnd: c.periodEnd,
        generationKey: BASE_GENERATION_KEY,
        origin: "RULE",
        recurrenceAnchor: {},
        sourceSnapshot: { parameterValues: c.parameterValues },
        evaluationHash: c.evaluationHash,
        createdById: ctx.userId,
      });
    }
    if (cycleRows.length > 0) await tx.serviceCycle.createMany({ data: cycleRows });

    const cycleIds = [...cycleIdByKey.values()];
    const existingOccurrences = await tx.deadlineOccurrence.findMany({
      where: { clientServiceId, cycleId: { in: cycleIds } },
      select: { cycleId: true, milestoneKey: true, scheduleEntryKey: true },
    });
    const seen = new Set(existingOccurrences.map((o) => o.cycleId + "|" + o.milestoneKey + "|" + o.scheduleEntryKey));
    const occurrenceRows: Prisma.DeadlineOccurrenceCreateManyInput[] = [];
    for (const o of plan.occurrences) {
      const cycleId = cycleIdByKey.get(o.cycleKey);
      if (!cycleId) continue;
      const key = cycleId + "|" + o.milestoneKey + "|" + o.scheduleEntryKey;
      if (seen.has(key)) continue;
      seen.add(key);
      occurrenceRows.push({
        workspaceId: ctx.workspaceId,
        companyId,
        ownershipScope: "SERVICE",
        clientServiceId,
        cycleId,
        ruleVersionId: o.ruleVersionId,
        milestoneKey: o.milestoneKey,
        scheduleEntryKey: o.scheduleEntryKey,
        deadlineType: o.deadlineType,
        calculatedDueDate: o.dueDate,
        operativeDueDate: o.dueDate,
        status: "OPEN",
        origin: "RULE",
      });
    }
    if (occurrenceRows.length > 0) await tx.deadlineOccurrence.createMany({ data: occurrenceRows });

    const counts = { cyclesCreated: cycleRows.length, occurrencesCreated: occurrenceRows.length };
    await writeAudit(tx, ctx, {
      action: "SERVICE_CYCLES_GENERATED",
      resource: "services",
      resourceId: clientServiceId,
      summary: "Generated " + counts.cyclesCreated + " cycles and " + counts.occurrencesCreated + " deadlines",
      after: counts,
    });
    return counts;
  });
}
