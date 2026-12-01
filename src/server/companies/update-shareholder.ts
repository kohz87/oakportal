import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertShareholderTotal } from "./assert-shareholder-total";
import { assertCompanyLive } from "./assert-company-live";
import { assertContactExists } from "./assert-contact-exists";
import { idNumberFields } from "./id-number-fields";
import { updateShareholderSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

// Changes a shareholding. Omitting idNumber keeps the stored ID number; null clears it.
export async function updateShareholder(ctx: Ctx, input: unknown) {
  const { companyId, shareholderId, idNumber, ...patch } = parseOrThrow(updateShareholderSchema, input);
  await requirePermission(ctx, "companies", "update");
  await assertContactExists(ctx, patch.contactId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyShareholder.findFirst({ where: { id: shareholderId, companyId } });
    if (!before) throw new NotFoundError("Shareholder not found.");
    const after = await tx.companyShareholder.update({
      where: { id: shareholderId },
      data: { ...patch, ...idNumberFields(idNumber) },
    });
    await assertShareholderTotal(tx, companyId, shareholderId);
    const currentShareholderCount = await tx.companyShareholder.count({ where: { companyId, isCurrent: true } });
    await tx.company.update({ where: { id: companyId }, data: { currentShareholderCount } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_SHAREHOLDER_UPDATED",
      resource: "companies",
      resourceId: companyId,
      summary: "Updated shareholder " + after.name,
      before: auditJson(withoutIdSecrets(before)),
      after: auditJson(withoutIdSecrets(after)),
    });
    return toPlain(withoutIdSecrets(after));
  });
}
