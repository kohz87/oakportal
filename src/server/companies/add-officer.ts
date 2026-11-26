import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertContactExists } from "./assert-contact-exists";
import { idNumberFields } from "./id-number-fields";
import { addOfficerSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

// Adds an officer to a live company. A plain ID number is encrypted and hashed; only last4 is kept readable.
export async function addOfficer(ctx: Ctx, input: unknown) {
  const { idNumber, ...fields } = parseOrThrow(addOfficerSchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertContactExists(ctx, fields.contactId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: fields.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const row = await tx.companyOfficer.create({
      data: { ...fields, workspaceId: ctx.workspaceId, ...idNumberFields(idNumber) },
    });
    const currentOfficerCount = await tx.companyOfficer.count({ where: { companyId: fields.companyId, isCurrent: true } });
    await tx.company.update({ where: { id: fields.companyId }, data: { currentOfficerCount } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_OFFICER_ADDED",
      resource: "companies",
      resourceId: fields.companyId,
      summary: "Added officer " + row.name,
      after: auditJson(withoutIdSecrets(row)),
    });
    return toPlain(withoutIdSecrets(row));
  });
}
