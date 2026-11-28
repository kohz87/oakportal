import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { z } from "zod";
import { auditJson } from "./audit-json";
import { idNumberFields } from "./id-number-fields";
import type { addOfficerSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

export type OfficerRowInput = z.output<typeof addOfficerSchema>;

// Writes one officer inside a transaction the caller opened: the row, the company's officer count and the audit entry.
// The caller has checked the permission, the linked contact and that the company is live. A plain ID number is
// encrypted and hashed; only last4 is kept readable.
export async function writeOfficerRow(tx: ScopedTx, ctx: Ctx, input: OfficerRowInput) {
  const { idNumber, ...fields } = input;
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
}
