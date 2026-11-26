import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { assertContactExists } from "./assert-contact-exists";
import { idNumberFields } from "./id-number-fields";
import { updateOfficerSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

// Changes officer details. Omitting idNumber keeps the stored ID number; null clears it.
export async function updateOfficer(ctx: Ctx, input: unknown) {
  const { companyId, officerId, idNumber, ...patch } = parseOrThrow(updateOfficerSchema, input);
  await requirePermission(ctx, "companies", "update");
  await assertContactExists(ctx, patch.contactId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyOfficer.findFirst({ where: { id: officerId, companyId } });
    if (!before) throw new NotFoundError("Officer not found.");
    const after = await tx.companyOfficer.update({
      where: { id: officerId },
      data: { ...patch, ...idNumberFields(idNumber) },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_OFFICER_UPDATED",
      resource: "companies",
      resourceId: companyId,
      summary: "Updated officer " + after.name,
      before: auditJson(withoutIdSecrets(before)),
      after: auditJson(withoutIdSecrets(after)),
    });
    return toPlain(withoutIdSecrets(after));
  });
}
