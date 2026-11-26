import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addFormerNameSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Records a former name of a live company with the period it applied.
export async function addFormerName(ctx: Ctx, input: unknown) {
  const { companyId, ...fields } = parseOrThrow(addFormerNameSchema, input);
  await requirePermission(ctx, "companies", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const row = await tx.companyFormerName.create({ data: { ...fields, companyId, workspaceId: ctx.workspaceId } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_FORMER_NAME_ADDED",
      resource: "companies",
      resourceId: companyId,
      summary: "Added former name " + row.formerName,
      after: auditJson(row),
    });
    return toPlain(row);
  });
}
