import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { UNKNOWN_FORMER_NAME_DAY, isUnknownFormerNameDay } from "@/lib/companies/unknown-former-name-day";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatDayKey } from "@/lib/time/format-day-key";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeCompanyNameSchema } from "./schemas";

// Changes a company's name and keeps the old one as a former name, dated from the effective date. The former name runs
// from the previous former name's end (or the incorporation date, or the effective date when neither is known) to the
// effective date. Existing former names are never edited. The date cannot be before the last former name ended or before
// incorporation, so the history never overlaps. The company's own former name and name-changed date (shown on the Profile tab)
// are set too; a name held only in those columns is first kept as a former-name row (with no date held, a row whose dates are the
// "not recorded" day, which the Former names card says so and which never counts as a period end). People only; the name, the former name and the audit entry are
// written in one transaction.
export async function changeCompanyName(
  ctx: Ctx,
  input: unknown,
): Promise<{ name: string; formerNameId: string }> {
  const data = parseOrThrow(changeCompanyNameSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change a company name.");
  await requirePermission(ctx, "companies", "update");
  const newName = data.newName;
  if (data.effectiveDate > storedDayKey(sgToday())) {
    throw new ValidationError("The effective date cannot be in the future.", {
      effectiveDate: ["The effective date cannot be in the future."],
    });
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null } });
    if (!company) throw new NotFoundError("Company not found.");
    const collapse = (text: string): string => text.replace(/\s+/g, " ").trim();
    if (collapse(company.name) === collapse(newName)) {
      throw new ValidationError("That is already the company's name.", { newName: ["That is already the company's name."] });
    }
    let formerNames = await tx.companyFormerName.findMany({ where: { companyId: company.id } });
    // A migrated company can hold a former name (and maybe the day it changed) only in its own columns. Keep that name as a
    // former-name row first, so it is not lost: ending on that day, or with both dates "not recorded" when no day is held.
    const held = company.formerName ? collapse(company.formerName) : "";
    if (held !== "" && !formerNames.some((row) => collapse(row.formerName) === held)) {
      const heldEnd = company.dateOfNameChange;
      const unknown = dayKeyToDbDate(UNKNOWN_FORMER_NAME_DAY);
      const migrated = await tx.companyFormerName.create({
        data: {
          workspaceId: ctx.workspaceId,
          companyId: company.id,
          formerName: company.formerName as string,
          effectiveFrom: !heldEnd ? unknown : company.incorporationDate && company.incorporationDate < heldEnd ? company.incorporationDate : heldEnd,
          effectiveTo: heldEnd ?? unknown,
        },
      });
      formerNames = [...formerNames, migrated];
    }
    const lastEnd = formerNames
      .map((row) => (row.effectiveTo && !isUnknownFormerNameDay(row.effectiveTo) ? storedDayKey(row.effectiveTo) : null))
      .filter((day): day is string => day !== null)
      .sort()
      .pop();
    if (lastEnd && data.effectiveDate < lastEnd) {
      const message = "The new name must take effect on or after " + formatDayKey(lastEnd) + ", when the last former name ended.";
      throw new ValidationError(message, { effectiveDate: [message] });
    }
    if (company.incorporationDate && data.effectiveDate < storedDayKey(company.incorporationDate)) {
      const message = "The new name cannot take effect before the company was incorporated.";
      throw new ValidationError(message, { effectiveDate: [message] });
    }
    const effectiveTo = dayKeyToDbDate(data.effectiveDate);
    const effectiveFrom = lastEnd ? dayKeyToDbDate(lastEnd) : (company.incorporationDate ?? effectiveTo);
    const oldName = company.name;
    const formerName = await tx.companyFormerName.create({
      data: {
        workspaceId: ctx.workspaceId,
        companyId: company.id,
        formerName: oldName,
        effectiveFrom,
        effectiveTo,
      },
    });
    await tx.company.update({ where: { id: company.id }, data: { name: newName, formerName: oldName, dateOfNameChange: effectiveTo } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_NAME_CHANGED",
      resource: "companies",
      resourceId: company.id,
      summary:
        "Changed the name of " + oldName + " to " + newName + ", effective " + formatDayKey(data.effectiveDate),
      before: { name: oldName, formerName: company.formerName, dateOfNameChange: company.dateOfNameChange ? storedDayKey(company.dateOfNameChange) : null },
      after: { name: newName, formerName: oldName, dateOfNameChange: data.effectiveDate, formerNameId: formerName.id, effectiveDate: data.effectiveDate },
    });
    return { name: newName, formerNameId: formerName.id };
  });
}
