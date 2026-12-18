import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { ConflictError, ValidationError } from "@/lib/errors";
import { formatDayKey } from "@/lib/time/format-day-key";
import { assertPeriodRules } from "./assert-period-rules";

// When the incorporation date changes, the stored first period (the one that starts on the old date) starts on the new date instead,
// with its end, years of assessment and notes kept. If the result breaks a period rule (18 months, overlap) the save is refused,
// with the message on the incorporation date field. Nothing happens when no stored period starts on the old date.
export async function moveFirstPeriodStart(
  tx: ScopedTx,
  ctx: Ctx,
  company: { id: string; name: string },
  oldIncorporation: Date | null,
  newIncorporation: Date | null,
): Promise<void> {
  if (!oldIncorporation || !newIncorporation || oldIncorporation.getTime() === newIncorporation.getTime()) return;
  const period = await tx.companyFinancialPeriod.findFirst({ where: { companyId: company.id, periodStart: oldIncorporation }, orderBy: { periodEnd: "asc" } });
  if (!period) return;
  const start = storedDayKey(newIncorporation);
  const end = storedDayKey(period.periodEnd);
  try {
    await assertPeriodRules(tx, { id: company.id, incorporationDate: newIncorporation }, { periodStart: start, periodEnd: end }, period.id);
  } catch (err) {
    if (err instanceof ValidationError || err instanceof ConflictError) {
      const message = "The first financial period (" + formatDayKey(storedDayKey(oldIncorporation)) + " to " + formatDayKey(end) + ") cannot start on the new date: " + err.message;
      throw new ValidationError(message, { incorporationDate: [message] });
    }
    throw err;
  }
  await tx.companyFinancialPeriod.update({ where: { id: period.id }, data: { periodStart: newIncorporation } });
  await writeAudit(tx, ctx, {
    action: "FINANCIAL_PERIOD_MOVED",
    resource: "companies",
    resourceId: company.id,
    summary: "Moved the start of the first financial period of " + company.name + " to " + formatDayKey(start) + ", the new incorporation date",
    before: { start: storedDayKey(oldIncorporation), end },
    after: { start, end },
  });
}
