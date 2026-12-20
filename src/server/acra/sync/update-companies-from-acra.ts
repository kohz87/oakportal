import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { logger } from "@/lib/log/logger";
import { auditJson } from "@/server/companies/audit-json";
import { requirePermission } from "@/lib/permissions/require-permission";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { ACRA_COMPANY_BEAT_EVERY } from "./acra-sync-config";
import { acraSyncErrorText } from "./acra-sync-error-text";
import { lockCompanyDates } from "./lock-company-dates";
import { isLaterAcraDate } from "./is-later-acra-date";
import { readAcraIsoDate } from "./read-acra-iso-date";

type DateField = "lastArFiledDate" | "accountsDueDate";
// The scoped transaction has the raw query the lock uses; only its generated type differs from the plain client type.
type LockTx = Parameters<typeof lockCompanyDates>[0];

// Moves a company's last annual return date and accounts due date forward to a later real ACRA date. "na" and a date no later than
// the stored one change nothing. The "later than" test is part of the update itself, so a later date a person entered a moment ago is never
// overwritten. The company row is locked before the dates are read, so the audit entry's "before" is what the update replaced. A company that changed gets one audit entry and its deadlines are re-dated. One company failing is logged and the rest go on:
// the update is safe to repeat, and the daily run repeats it. beat is the sync's heartbeat, called every few companies. Returns how many changed.
export async function updateCompaniesFromAcra(ctx: Ctx, beat: () => Promise<void> = async () => undefined): Promise<number> {
  await requirePermission(ctx, "companies", "update");
  const scoped = getScopedDb(ctx);
  const companies = await scoped.company.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true, uen: true, lastArFiledDate: true, accountsDueDate: true },
  });
  if (companies.length === 0) return 0;

  const records = await scoped.acraEntity.findMany({
    where: { uen: { in: companies.map((company) => company.uen.trim()), mode: "insensitive" } },
    select: { uen: true, accountDueDate: true, annualReturnDate: true },
  });
  const recordByUen = new Map(records.map((record) => [record.uen.trim().toUpperCase(), record]));

  let updated = 0;
  let failed = 0;
  for (const [index, company] of companies.entries()) {
    if (index % ACRA_COMPANY_BEAT_EVERY === 0) await beat();
    const record = recordByUen.get(company.uen.trim().toUpperCase());
    if (!record) continue;

    const wanted: Partial<Record<DateField, Date>> = {};
    const annualReturnDate = readAcraIsoDate(record.annualReturnDate);
    if (annualReturnDate && isLaterAcraDate(annualReturnDate, company.lastArFiledDate)) wanted.lastArFiledDate = dayKeyToDbDate(annualReturnDate);
    const accountDueDate = readAcraIsoDate(record.accountDueDate);
    if (accountDueDate && isLaterAcraDate(accountDueDate, company.accountsDueDate)) wanted.accountsDueDate = dayKeyToDbDate(accountDueDate);
    if (Object.keys(wanted).length === 0) continue;

    try {
      const changed = await scoped.$transaction(async (tx) => {
        // The row lock comes first, so "before" is what the updates below replace, whatever a person saves in the meantime.
        const before = await lockCompanyDates(tx as unknown as LockTx, ctx.workspaceId, company.id);
        if (!before) return false;
        // Only a field the update really changed counts (a person's later date saved in between makes it change nothing),
        // and only those fields are recorded in the audit entry.
        const applied: Partial<Record<DateField, Date>> = {};
        for (const field of Object.keys(wanted) as DateField[]) {
          const date = wanted[field]!;
          const result = await tx.company.updateMany({ where: { id: company.id, deletedAt: null, OR: [{ [field]: null }, { [field]: { lt: date } }] }, data: { [field]: date } });
          if (result.count > 0) applied[field] = date;
        }
        const fields = Object.keys(applied) as DateField[];
        if (fields.length === 0) return false;
        await writeAudit(tx, ctx, {
          action: "COMPANY_UPDATED",
          resource: "companies",
          resourceId: company.id,
          summary: "ACRA sync updated the compliance dates of " + company.name,
          before: auditJson(Object.fromEntries(fields.map((field) => [field, before[field]]))),
          after: auditJson(applied),
        });
        return true;
      });
      if (!changed) continue;
      // A later filing or due date moves the company's deadlines. Best-effort: the reconcile logs its own failures.
      await triggerDeadlineReconcile(ctx.workspaceId, { companyId: company.id });
      updated += 1;
    } catch (err) {
      failed += 1;
      logger.warn("ACRA sync could not update a company", { workspaceId: ctx.workspaceId, companyId: company.id, error: acraSyncErrorText(err, null) });
    }
  }
  if (failed > 0) logger.warn("ACRA sync left some companies for the next run", { workspaceId: ctx.workspaceId, failed });
  return updated;
}
