import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { endOfficerSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

// Ends an officer's appointment on a cessation date and refreshes the company's current officer count.
export async function endOfficer(ctx: Ctx, input: unknown) {
  const { companyId, officerId, cessationDate } = parseOrThrow(endOfficerSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyOfficer.findFirst({ where: { id: officerId, companyId } });
    if (!before) throw new NotFoundError("Officer not found.");
    if (before.appointmentDate && cessationDate.getTime() < before.appointmentDate.getTime()) {
      throw new ValidationError("Cessation date cannot be before the appointment date.", {
        cessationDate: ["Must be on or after the appointment date."],
      });
    }
    const after = await tx.companyOfficer.update({
      where: { id: officerId },
      data: { cessationDate, isCurrent: false },
    });
    const currentOfficerCount = await tx.companyOfficer.count({ where: { companyId, isCurrent: true } });
    await tx.company.update({ where: { id: companyId }, data: { currentOfficerCount } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_OFFICER_ENDED",
      resource: "companies",
      resourceId: companyId,
      summary: "Ended appointment of " + after.name,
      before: auditJson(withoutIdSecrets(before)),
      after: auditJson(withoutIdSecrets(after)),
    });
    return toPlain(withoutIdSecrets(after));
  });
}
