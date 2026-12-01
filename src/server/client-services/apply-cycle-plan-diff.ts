import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import { isWorkedOnDeadline } from "@/lib/deadlines/is-worked-on-deadline";
import { newId } from "@/lib/ids/new-id";
import { sgToday } from "@/lib/deadlines/sg-today";
import type { CyclePlan } from "./build-cycle-plan";

// Generation key of the rule-generated cycles (the same key writeCyclePlan used).
const BASE_GENERATION_KEY = "BASE";
// Set on every row this diff cancels. Only rows carrying this exact reason are reinstated if they are planned again.
export const RECONCILE_CANCEL_REASON = "No longer in the service plan.";

export type ApplyCyclePlanDiffInput = {
  clientServiceId: string;
  companyId: string;
  calendarId: string | null;
  calendarRevision: number | null;
  planned: CyclePlan;
  // Rules whose dates could not be calculated this run: their existing open deadlines are left as they are.
  keepRuleIds?: ReadonlySet<string>;
};
// kept: open deadlines that are no longer planned but were worked on, so they stay open for review.
export type CyclePlanDiffCounts = { created: number; redated: number; cancelled: number; kept: number };
// The transaction client of getScopedDb(ctx).$transaction(...): a plain Prisma.TransactionClient does not accept it.
export type ScopedTransactionClient = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

// Brings a service's rule cycles and deadlines in line with the plan. Runs inside the caller's transaction (tx must
// come from getScopedDb(ctx).$transaction). Missing cycles and deadlines are inserted. OPEN deadlines always take the
// planned calculated date; the operative date changes only when there is no manual override. OPEN deadlines that are
// no longer planned are cancelled with a reason. COMPLETED and WAIVED rows, and manually cancelled rows, are never
// touched. One audit row, written only when a count is non-zero.
export async function applyCyclePlanDiff(
  tx: ScopedTransactionClient,
  ctx: Ctx,
  input: ApplyCyclePlanDiffInput,
): Promise<CyclePlanDiffCounts> {
  const { clientServiceId, companyId, calendarId, calendarRevision, planned, keepRuleIds } = input;
  const occurrenceKey = (cycleKey: string, milestoneKey: string, scheduleEntryKey: string) =>
    cycleKey + "|" + milestoneKey + "|" + scheduleEntryKey;

  // Existing rule cycles, keyed by "ruleId|periodKey" (the planned cycleKey).
  const existingCycles = await tx.serviceCycle.findMany({
    where: { clientServiceId, origin: "RULE", generationKey: BASE_GENERATION_KEY },
    select: {
      id: true,
      ruleId: true,
      periodKey: true,
      ruleVersionId: true,
      evaluationHash: true,
      periodStart: true,
      periodEnd: true,
      businessCalendarId: true,
      businessCalendarRevision: true,
    },
  });
  const cycleIdByKey = new Map<string, string>();
  const cycleKeyById = new Map<string, string>();
  const existingCycleById = new Map(existingCycles.map((c) => [c.id, c] as const));
  for (const c of existingCycles) {
    const key = c.ruleId + "|" + c.periodKey;
    cycleIdByKey.set(key, c.id);
    cycleKeyById.set(c.id, key);
  }

  // Read the existing deadlines before inserting cycles: they can only reference cycles that already exist.
  const existingOccurrences = await tx.deadlineOccurrence.findMany({
    where: { clientServiceId, cycleId: { in: existingCycles.map((c) => c.id) } },
    select: {
      id: true,
      cycleId: true,
      milestoneKey: true,
      scheduleEntryKey: true,
      status: true,
      cancellationReason: true,
      calculatedDueDate: true,
      operativeDueDate: true,
      dateOverridden: true,
      notes: true,
      periodProvisional: true,
      ruleVersionId: true,
      deadlineType: true,
    },
  });
  const existingByKey = new Map<string, (typeof existingOccurrences)[number]>();
  for (const o of existingOccurrences) {
    existingByKey.set(occurrenceKey(cycleKeyById.get(o.cycleId) ?? "", o.milestoneKey, o.scheduleEntryKey), o);
  }

  // 1. Cycles: insert the missing ones, refresh the bookkeeping of the existing ones.
  const cycleRows: Prisma.ServiceCycleCreateManyInput[] = [];
  for (const c of planned.cycles) {
    const existingId = cycleIdByKey.get(c.cycleKey);
    if (existingId === undefined) {
      const id = newId();
      cycleIdByKey.set(c.cycleKey, id);
      cycleRows.push({
        id,
        workspaceId: ctx.workspaceId,
        companyId,
        ownershipScope: "SERVICE",
        clientServiceId,
        ruleId: c.ruleId,
        ruleVersionId: c.ruleVersionId,
        businessCalendarId: calendarId,
        businessCalendarRevision: calendarRevision,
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
      continue;
    }
    const current = existingCycleById.get(existingId);
    const changed =
      current !== undefined &&
      (current.ruleVersionId !== c.ruleVersionId ||
        current.evaluationHash !== c.evaluationHash ||
        current.periodStart.getTime() !== c.periodStart.getTime() ||
        current.periodEnd.getTime() !== c.periodEnd.getTime() ||
        current.businessCalendarId !== calendarId ||
        current.businessCalendarRevision !== calendarRevision);
    if (changed) {
      await tx.serviceCycle.update({
        where: { id: existingId },
        data: {
          ruleVersionId: c.ruleVersionId,
          evaluationHash: c.evaluationHash,
          periodStart: c.periodStart,
          periodEnd: c.periodEnd,
          businessCalendarId: calendarId,
          businessCalendarRevision: calendarRevision,
        },
      });
    }
  }
  if (cycleRows.length > 0) await tx.serviceCycle.createMany({ data: cycleRows });

  // 2. Deadlines: insert missing, re-date OPEN ones, reinstate ones this diff cancelled that are planned again.
  const plannedKeys = new Set<string>();
  const newRows: Prisma.DeadlineOccurrenceCreateManyInput[] = [];
  const today = sgToday();
  let created = 0;
  let redated = 0;
  for (const o of planned.occurrences) {
    const key = occurrenceKey(o.cycleKey, o.milestoneKey, o.scheduleEntryKey);
    if (plannedKeys.has(key)) continue;
    plannedKeys.add(key);
    const existing = existingByKey.get(key);
    if (existing === undefined) {
      const cycleId = cycleIdByKey.get(o.cycleKey);
      if (cycleId === undefined) continue;
      newRows.push({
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
        periodProvisional: o.periodProvisional,
        // Made after its due date: whether it was already filed is unknown until someone records it.
        filingStatusUnconfirmed: o.dueDate < today,
      });
      created++;
      continue;
    }
    const reinstate = existing.status === "CANCELLED" && existing.cancellationReason === RECONCILE_CANCEL_REASON;
    if (existing.status !== "OPEN" && !reinstate) continue;
    const calculatedChanged = existing.calculatedDueDate.getTime() !== o.dueDate.getTime();
    const operativeChanged = !existing.dateOverridden && existing.operativeDueDate.getTime() !== o.dueDate.getTime();
    const otherChanged = existing.ruleVersionId !== o.ruleVersionId || existing.deadlineType !== o.deadlineType;
    const provisionalChanged = existing.periodProvisional !== o.periodProvisional;
    if (!reinstate && !calculatedChanged && !operativeChanged && !otherChanged && !provisionalChanged) continue;
    await tx.deadlineOccurrence.update({
      where: { id: existing.id },
      data: {
        ruleVersionId: o.ruleVersionId,
        deadlineType: o.deadlineType,
        periodProvisional: o.periodProvisional,
        calculatedDueDate: o.dueDate,
        ...(existing.dateOverridden ? {} : { operativeDueDate: o.dueDate }),
        ...(reinstate ? { status: "OPEN", cancelledAt: null, cancelledById: null, cancellationReason: null, ...(o.dueDate < today ? { filingStatusUnconfirmed: true } : {}) } : {}),
      },
    });
    if (reinstate) created++;
    else if (calculatedChanged || operativeChanged) redated++;
  }
  if (newRows.length > 0) await tx.deadlineOccurrence.createMany({ data: newRows });

  // 3. OPEN deadlines whose cycle or milestone is no longer planned are cancelled, unless staff worked on them:
  // those stay open and are flagged for review.
  const notPlanned = existingOccurrences.filter(
    (o) =>
      o.status === "OPEN" &&
      !keepRuleIds?.has(existingCycleById.get(o.cycleId)?.ruleId ?? "") &&
      !plannedKeys.has(occurrenceKey(cycleKeyById.get(o.cycleId) ?? "", o.milestoneKey, o.scheduleEntryKey)),
  );
  const linked = notPlanned.length === 0
    ? []
    : await tx.task.findMany({
        where: { deadlineOccurrenceId: { in: notPlanned.map((o) => o.id) }, deletedAt: null },
        select: { deadlineOccurrenceId: true },
      });
  const linkedIds = new Set(linked.map((t) => t.deadlineOccurrenceId));
  const workedOn = notPlanned.filter((o) => isWorkedOnDeadline(o, linkedIds.has(o.id)));
  const toCancel = notPlanned.filter((o) => !workedOn.includes(o)).map((o) => o.id);
  let cancelled = 0;
  if (toCancel.length > 0) {
    const result = await tx.deadlineOccurrence.updateMany({
      where: { id: { in: toCancel }, status: "OPEN" },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelledById: ctx.userId, cancellationReason: RECONCILE_CANCEL_REASON },
    });
    cancelled = result.count;
  }
  const kept = workedOn.length;
  const toFlag = workedOn.filter((o) => !o.periodProvisional).map((o) => o.id);
  if (toFlag.length > 0) {
    await tx.deadlineOccurrence.updateMany({ where: { id: { in: toFlag }, status: "OPEN" }, data: { periodProvisional: true } });
  }

  const cyclesCreated = cycleRows.length;
  if (created + redated + cancelled + cyclesCreated + toFlag.length > 0) {
    await writeAudit(tx, ctx, {
      action: "SERVICE_DEADLINES_RECONCILED",
      resource: "services",
      resourceId: clientServiceId,
      summary: "Deadlines reconciled: " + created + " added, " + redated + " re-dated, " + cancelled + " cancelled" + (kept > 0 ? ", " + kept + " kept for review" : ""),
      after: { created, redated, cancelled, kept, cyclesCreated },
    });
  }
  return { created, redated, cancelled, kept };
}
