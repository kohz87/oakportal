import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { z } from "zod";
import { auditJson } from "./audit-json";
import type { addChargeSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toPlain } from "./to-plain";

export type ChargeRowInput = z.output<typeof addChargeSchema>;

// Writes one charge inside a transaction the caller opened, refreshing activeChargeCount and hasCharges and writing
// the audit entry. The caller has checked the permission, the charge holder contact and that the company is live.
export async function writeChargeRow(tx: ScopedTx, ctx: Ctx, input: ChargeRowInput) {
  const { companyId, ...fields } = input;
  const row = await tx.companyCharge.create({ data: { ...fields, companyId, workspaceId: ctx.workspaceId } });
  const activeChargeCount = await tx.companyCharge.count({ where: { companyId, isFullyDischarged: false } });
  await tx.company.update({
    where: { id: companyId },
    data: { activeChargeCount, hasCharges: activeChargeCount > 0 },
  });
  await writeAudit(tx, ctx, {
    action: "COMPANY_CHARGE_ADDED",
    resource: "companies",
    resourceId: companyId,
    summary: "Added charge in favour of " + row.chargeHolderName,
    after: auditJson(row),
  });
  return toPlain(row);
}
