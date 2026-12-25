import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { auditJson } from "./audit-json";
import { removeOfficerEndSchema } from "./schemas";
import { withoutIdSecrets } from "./without-id-secrets";

// Takes back a cessation date that still lies ahead: the officer stays, with no end date. One who has left already stays in the history as they are.
export async function removeOfficerEnd(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId, officerId } = parseOrThrow(removeOfficerEndSchema, input);
  await requirePermission(ctx, "companies", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyOfficer.findFirst({ where: { id: officerId, companyId } });
    if (!before) throw new NotFoundError("Officer not found.");
    if (before.cessationDate === null || before.cessationDate <= sgToday()) throw new ConflictError("Only an end date that is still to come can be removed.");
    const after = await tx.companyOfficer.update({ where: { id: officerId }, data: { cessationDate: null, isCurrent: true } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_OFFICER_END_REMOVED",
      resource: "companies",
      resourceId: companyId,
      summary: "Removed the end date of " + after.name,
      before: auditJson(withoutIdSecrets(before)),
      after: auditJson(withoutIdSecrets(after)),
    });
  });
}
