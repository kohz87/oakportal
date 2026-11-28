import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { Company } from "@/generated/prisma/client";
import { auditJson } from "./audit-json";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Changes the owner of a company row already loaded inside the caller's transaction, with its audit entry.
// Returns the updated row, or the same row when the owner is unchanged. The caller checks the owner is a member.
export async function writeCompanyOwner(
  tx: ScopedTx,
  ctx: Ctx,
  before: Company,
  ownerUserId: string | null,
): Promise<Company> {
  if (before.ownerUserId === ownerUserId) return before;
  const after = await tx.company.update({ where: { id: before.id }, data: { ownerUserId } });
  await writeAudit(tx, ctx, {
    action: "COMPANY_OWNER_CHANGED",
    resource: "companies",
    resourceId: before.id,
    summary: "Owner of " + after.name + " changed",
    before: auditJson({ ownerUserId: before.ownerUserId }),
    after: auditJson({ ownerUserId: after.ownerUserId }),
  });
  return after;
}
