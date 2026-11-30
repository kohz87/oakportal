import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { markBilledSchema } from "../schemas";
import { assertTieredQuantitiesEntered } from "./assert-tiered-quantities-entered";

export type MarkBilledResult = { billed: number; skipped: number };

// Marks open occurrences billed on a date with an optional invoice reference. Rows that are not open are skipped. A tiered
// occurrence with no quantity entered yet refuses the whole request.
export async function markOccurrencesBilled(ctx: Ctx, input: unknown): Promise<MarkBilledResult> {
  assertPersonOrAgentAct(ctx, "mark_occurrences_billed", "Agents cannot change billing. A person has to do this.");
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(markBilledSchema, input);
  const ids = [...new Set(data.ids)];
  const reference = data.externalReference ? data.externalReference : null;
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertTieredQuantitiesEntered(tx, ids);
    const now = new Date();
    // The audit names the rows that really changed, not the ones that were asked for (some may have been skipped).
    const openIds = (await tx.billingOccurrence.findMany({ where: { id: { in: ids }, status: "OPEN" }, select: { id: true } })).map((row) => row.id);
    const result = await tx.billingOccurrence.updateMany({
      where: { id: { in: openIds }, status: "OPEN" },
      data: {
        status: "BILLED",
        billedDate: dayKeyToDbDate(data.billedDate),
        markedBilledAt: now,
        markedBilledById: ctx.userId,
        externalReference: reference,
      },
    });
    if (result.count > 0) {
      await writeAudit(tx, ctx, {
        action: "BILLING_OCCURRENCES_BILLED",
        resource: "billing",
        summary: "Marked " + result.count + " billing occurrence" + (result.count === 1 ? "" : "s") + " billed on " + data.billedDate,
        after: { ids: openIds, skippedIds: ids.filter((id) => !openIds.includes(id)), billedDate: data.billedDate, externalReference: reference },
      });
    }
    return { billed: result.count, skipped: ids.length - result.count };
  });
}
