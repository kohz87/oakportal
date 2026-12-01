import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { z } from "zod";
import { assertShareholderTotal } from "./assert-shareholder-total";
import { auditJson } from "./audit-json";
import { idNumberFields } from "./id-number-fields";
import type { addShareholderSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toPlain } from "./to-plain";
import { withoutIdSecrets } from "./without-id-secrets";

export type ShareholderRowInput = z.output<typeof addShareholderSchema>;

// Writes one shareholding inside a transaction the caller opened: the row, the company's shareholder count and the
// audit entry. The caller has checked the permission, the linked contact and that the company is live.
export async function writeShareholderRow(tx: ScopedTx, ctx: Ctx, input: ShareholderRowInput) {
  const { idNumber, ...fields } = input;
  const row = await tx.companyShareholder.create({
    data: { ...fields, workspaceId: ctx.workspaceId, ...idNumberFields(idNumber) },
  });
  await assertShareholderTotal(tx, fields.companyId, row.id);
  const currentShareholderCount = await tx.companyShareholder.count({
    where: { companyId: fields.companyId, isCurrent: true },
  });
  await tx.company.update({ where: { id: fields.companyId }, data: { currentShareholderCount } });
  await writeAudit(tx, ctx, {
    action: "COMPANY_SHAREHOLDER_ADDED",
    resource: "companies",
    resourceId: fields.companyId,
    summary: "Added shareholder " + row.name,
    after: auditJson(withoutIdSecrets(row)),
  });
  return toPlain(withoutIdSecrets(row));
}
