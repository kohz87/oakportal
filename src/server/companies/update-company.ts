import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { assertOwnerIsMember } from "./assert-owner-is-member";
import { updateCompanySchema } from "./schemas";
import { auditJson } from "./audit-json";
import { pickFields } from "./pick-fields";
import { toPlain } from "./to-plain";
import { writeCompanyAddress } from "./write-company-address";
import { writeCompanyOwner } from "./write-company-owner";
import { writePaidUpCapital } from "./write-paid-up-capital";

// Changes profile fields, and in the same transaction the owner, registered address and paid-up capital when they
// are given (undefined leaves them alone). Stage and deletion have their own services. UEN is not editable.
export async function updateCompany(ctx: Ctx, input: unknown) {
  const { companyId, ownerUserId, registeredAddress, paidUpCapital, ...patch } = parseOrThrow(
    updateCompanySchema,
    input,
  );
  await requirePermission(ctx, "companies", "update");
  await assertOwnerIsMember(ctx, ownerUserId);
  const keys = Object.keys(patch);
  let datesChanged = false;
  const result = await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    let row = before;
    if (keys.length > 0) {
      row = await tx.company.update({ where: { id: companyId }, data: patch });
      datesChanged =
        before.financialYearEndDay !== row.financialYearEndDay ||
        before.financialYearEndMonth !== row.financialYearEndMonth ||
        before.incorporationDate?.getTime() !== row.incorporationDate?.getTime();
      await writeAudit(tx, ctx, {
        action: "COMPANY_UPDATED",
        resource: "companies",
        resourceId: companyId,
        summary: "Updated profile of " + row.name,
        before: auditJson(pickFields(before, keys)),
        after: auditJson(pickFields(row, keys)),
      });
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
  return result;
}
