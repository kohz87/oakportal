import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { dateText } from "@/lib/labels/date-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { assertCompanyLive } from "./assert-company-live";
import { directorFeesSchema } from "./schemas";

const TAKEN = "This year already has directors' fees. Edit that entry instead.";

// Adds one financial year's directors' fees, or changes an entry by its id. One total per year: a second entry for a year is refused.
// Saving what is already there writes nothing. Needs companies:update, from a person. The audit entry names the year and never the
// amount. Documents already made keep the amount they were made with.
export async function saveDirectorFees(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(directorFeesSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change directors' fees directly.");
  await requirePermission(ctx, "companies", "update");
  const financialYearEnd = dayKeyToDbDate(data.financialYearEnd);
  const values = { financialYearEnd, amountCents: data.amountCents, currency: data.currency };
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      await assertCompanyLive(tx, data.companyId);
      const current = data.feesId ? await tx.companyDirectorFee.findFirst({ where: { id: data.feesId, companyId: data.companyId } }) : null;
      if (data.feesId && !current) throw new NotFoundError("These directors' fees are no longer there.");
      const before = current ? storedDayKey(current.financialYearEnd) : null;
      if (current && before === data.financialYearEnd && current.amountCents === data.amountCents && current.currency === data.currency) return;
      const row = current
        ? await tx.companyDirectorFee.update({ where: { id: current.id }, data: values })
        : await tx.companyDirectorFee.create({ data: { id: newId(), workspaceId: ctx.workspaceId, companyId: data.companyId, createdById: ctx.userId, ...values } });
      await writeAudit(tx, ctx, {
        action: current ? "DIRECTORS_FEES_CHANGED" : "DIRECTORS_FEES_ADDED",
        resource: "companies",
        resourceId: data.companyId,
        summary: (current ? "Changed" : "Added") + " the directors' fees for the year ended " + dateText(data.financialYearEnd),
        ...(before ? { before: { feesId: row.id, financialYearEnd: before } } : {}),
        after: { feesId: row.id, financialYearEnd: data.financialYearEnd },
      });
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ValidationError(undefined, { financialYearEnd: [TAKEN] });
    throw err;
  }
}
