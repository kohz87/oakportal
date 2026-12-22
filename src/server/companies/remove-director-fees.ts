import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { dateText } from "@/lib/labels/date-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { removeDirectorFeesSchema } from "./schemas";

// Removes one financial year's directors' fees. Needs companies:update, from a person. The audit entry names the year, not the amount.
export async function removeDirectorFees(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(removeDirectorFeesSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change directors' fees directly.");
  await requirePermission(ctx, "companies", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, data.companyId);
    const row = await tx.companyDirectorFee.findFirst({ where: { id: data.feesId, companyId: data.companyId }, select: { id: true, financialYearEnd: true } });
    if (!row) throw new NotFoundError("These directors' fees are no longer there.");
    await tx.companyDirectorFee.delete({ where: { id: row.id } });
    const financialYearEnd = storedDayKey(row.financialYearEnd);
    await writeAudit(tx, ctx, {
      action: "DIRECTORS_FEES_REMOVED",
      resource: "companies",
      resourceId: data.companyId,
      summary: "Removed the directors' fees for the year ended " + dateText(financialYearEnd),
      before: { feesId: row.id, financialYearEnd },
    });
  });
}
