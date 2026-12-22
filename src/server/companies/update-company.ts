import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { assertOwnerIsMember } from "./assert-owner-is-member";
import { updateCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { pickFields } from "./pick-fields";
import { toPlain } from "./to-plain";
import { keepPastFinancialPeriods } from "./keep-past-financial-periods";
import { writeCompanyAddress } from "./write-company-address";
import { writeCompanyOwner } from "./write-company-owner";
import { writePaidUpCapital } from "./write-paid-up-capital";
import { moveFirstPeriodStart } from "./move-first-period-start";
import { writeFirstFinancialYear } from "./write-first-financial-year";
import { archiveCompanyWork } from "./archive-company-work";
import { resumeArchivedServices } from "./resume-archived-services";
import { isTerminalCompanyStatus } from "./terminal-company-status";

// Changes profile fields, and in the same transaction the owner, registered address and paid-up capital when they
// are given (undefined leaves them alone). Stage and deletion have their own services. UEN is not editable.
// With requireFyeChoice (the staff form) a year-end change without fyeChange is refused: staff must say which it is.
// A firstFinancialYear confirms the first period after the profile is saved (people only).
// Clearing a set year end is refused without fyeClearReason (5 to 200 characters), which goes into the audit entry.
// A guard runs first inside the write's transaction; what it throws stops the write.
export async function updateCompany(ctx: Ctx, input: unknown, options: { requireFyeChoice?: boolean; guard?: (tx: ScopedTx) => Promise<void> } = {}) {
  const { companyId, ownerUserId, registeredAddress, paidUpCapital, fyeChange, fyeClearReason, firstFinancialYear, ...patch } = parseOrThrow(
    updateCompanySchema,
    input,
  );
  await requirePermission(ctx, "companies", "update");
  if (firstFinancialYear !== undefined && ctx.actor === "agent") {
    throw new PermissionError("Agents cannot confirm financial periods directly.");
  }
  await assertOwnerIsMember(ctx, ownerUserId);
  const keys = Object.keys(patch);
  let datesChanged = false;
  let resumedServiceIds: string[] = [];
  const result = await getScopedDb(ctx).$transaction(async (tx) => {
    await options.guard?.(tx);
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    let row = before;
    const fyeChanges =
      (patch.financialYearEndDay !== undefined && patch.financialYearEndDay !== before.financialYearEndDay) ||
      (patch.financialYearEndMonth !== undefined && patch.financialYearEndMonth !== before.financialYearEndMonth);
    // Setting a year end for the first time, or clearing it, is not a change or a correction: no choice is needed.
    const nextDay = patch.financialYearEndDay !== undefined ? patch.financialYearEndDay : before.financialYearEndDay;
    const nextMonth = patch.financialYearEndMonth !== undefined ? patch.financialYearEndMonth : before.financialYearEndMonth;
    const hadFye = before.financialYearEndDay !== null && before.financialYearEndMonth !== null;
    const willHaveFye = nextDay !== null && nextMonth !== null;
    // Clearing a year end that was set always needs a reason (staff form, agents and accepted proposals alike).
    const clearsFye = hadFye && !willHaveFye;
    if (clearsFye && !fyeClearReason) {
      throw new ValidationError("Say why the financial year end is being cleared.", {
        fyeClearReason: ["Say why the financial year end is being cleared (5 to 200 characters)."],
      });
    }
    if (fyeChanges && hadFye && willHaveFye && options.requireFyeChoice && !fyeChange) {
      throw new ValidationError("Say whether the company changed its year end or the old one was wrong.", {
        financialYearEndDay: ["Choose whether the company changed its financial year end or the old year end was wrong."],
      });
    }
    if (firstFinancialYear !== undefined && fyeChanges && hadFye && willHaveFye) {
      const message = "Change the year end and the first FYE in two saves.";
      throw new ValidationError(message, { firstFinancialYear: [message] });
    }
    // Moving into struck off / dissolved (etc.) stops its requests and pauses its services; moving back resumes those.
    if (patch.status !== undefined) {
      const wasEnded = isTerminalCompanyStatus(before.status);
      const willEnd = isTerminalCompanyStatus(patch.status);
      if (willEnd && !wasEnded) await archiveCompanyWork(tx, ctx, companyId, "ended");
      if (!willEnd && wasEnded) resumedServiceIds = await resumeArchivedServices(tx, ctx, companyId, "ended");
    }
    if (keys.length > 0) {
      row = await tx.company.update({ where: { id: companyId }, data: patch });
      datesChanged =
        before.financialYearEndDay !== row.financialYearEndDay ||
        before.financialYearEndMonth !== row.financialYearEndMonth ||
        before.incorporationDate?.getTime() !== row.incorporationDate?.getTime();
      // Periods that already ended under the old year end stay as they were; only later periods follow the new one.
      await keepPastFinancialPeriods(tx, ctx, {
        companyId,
        companyName: row.name,
        before: { financialYearEndDay: before.financialYearEndDay, financialYearEndMonth: before.financialYearEndMonth, incorporationDate: before.incorporationDate },
        after: { financialYearEndDay: row.financialYearEndDay, financialYearEndMonth: row.financialYearEndMonth },
        fyeChange,
      });
      await moveFirstPeriodStart(tx, ctx, row, before.incorporationDate, row.incorporationDate);
      await writeAudit(tx, ctx, {
        action: "COMPANY_UPDATED",
        resource: "companies",
        resourceId: companyId,
        summary: "Updated profile of " + row.name,
        before: auditJson(pickFields(before, keys)),
        after: auditJson({
          ...pickFields(row, keys),
          ...(fyeChanges && fyeChange ? { fyeChange } : {}),
          ...(clearsFye ? { fyeClearReason } : {}),
        }),
      });
    }
    if (firstFinancialYear !== undefined) {
      await writeFirstFinancialYear(tx, ctx, row, firstFinancialYear);
      datesChanged = true;
    }
    if (ownerUserId !== undefined) row = await writeCompanyOwner(tx, ctx, row, ownerUserId);
    if (registeredAddress) await writeCompanyAddress(tx, ctx, companyId, "REGISTERED_OFFICE", registeredAddress, true);
    if (paidUpCapital) await writePaidUpCapital(tx, ctx, companyId, paidUpCapital);
    return toPlain(
      paidUpCapital ? ((await tx.company.findFirst({ where: { id: companyId } })) ?? row) : row,
    );
  });
  // A new year end or incorporation date moves the company's filing periods, so its deadlines are re-dated.
  if (datesChanged) await triggerDeadlineReconcile(ctx.workspaceId, { companyId });
  for (const id of resumedServiceIds) await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId: id });
  return result;
}
